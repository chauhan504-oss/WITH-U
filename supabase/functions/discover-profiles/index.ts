import { createClient } from "npm:@supabase/supabase-js@2.89.0";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://chauhan504-oss.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const firebaseKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));

function ageFromDate(value: string) {
  const dob = new Date(value + "T00:00:00");
  if (!value || Number.isNaN(dob.getTime())) return 0;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  if (now.getMonth() < dob.getMonth() || (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate())) age--;
  return age;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const authorization = req.headers.get("Authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return json({ error: "Please log in again." }, 401);
    const { payload } = await jwtVerify(token, firebaseKeys, { issuer: "https://securetoken.google.com/with-u-cde23", audience: "with-u-cde23" });
    const uid = String(payload.sub || "");
    if (!uid || payload.firebase === undefined || payload.email_verified !== true) return json({ error: "Verified account required." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
    const secretKey = secretKeys ? JSON.parse(secretKeys).default : Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !secretKey) return json({ error: "Discover service is not configured." }, 503);
    const supabase = createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await req.json();

    if (body.action === "list") {
      const [likes, passes, blocks] = await Promise.all([
        supabase.from("profile_likes").select("to_user_id").eq("from_user_id", uid),
        supabase.from("profile_passes").select("to_user_id").eq("from_user_id", uid),
        supabase.from("user_blocks").select("blocker_id,blocked_id").or("blocker_id.eq." + uid + ",blocked_id.eq." + uid)
      ]);
      if (likes.error || passes.error || blocks.error) throw likes.error || passes.error || blocks.error;
      const excluded = new Set([
        ...(likes.data || []).map((r: any) => r.to_user_id),
        ...(passes.data || []).map((r: any) => r.to_user_id),
        ...(blocks.data || []).map((r: any) => r.blocker_id === uid ? r.blocked_id : r.blocker_id),
        uid
      ]);
      const [{ data, error }, { data: ownProfile, error: ownError }] = await Promise.all([
        supabase.from("discover_profiles")
          .select("user_id,display_name,age,country,city,bio,intentions,interests,photo_urls,main_photo_url,updated_at")
          .order("updated_at", { ascending: false }).limit(100),
        supabase.from("discover_profiles").select("user_id").eq("user_id", uid).maybeSingle()
      ]);
      if (error || ownError) throw error || ownError;
      if (!ownProfile) return json({ profiles: [], published: false });
      return json({
        profiles: (data || []).filter((p: any) => !excluded.has(p.user_id)).slice(0,60),
        published: true
      });
    }

    if (body.action === "unpublish") {
      const { error } = await supabase.from("discover_profiles").delete().eq("user_id", uid);
      if (error) throw error;
      return json({ published: false });
    }

    if (body.action === "publish") {
      const p = body.profile || {};
      const photos = Array.isArray(p.photoUrls) ? p.photoUrls.slice(0, 6) : [];
      const dob = String(p.dob || "");
      const name = String(p.name || "").trim();
      const country = String(p.country || "").trim();
      const city = String(p.city || "").trim();
      const intentions = Array.isArray(p.intentions) ? p.intentions : [];
      if (name.length < 2 || name.length > 80 || !country || country.length > 80 || !city || city.length > 80) {
        return json({ error: "Complete your name, country and city before publishing." }, 400);
      }
      if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(dob) || ageFromDate(dob) < 18) {
        return json({ error: "Only adults aged 18 and above can appear in Discover." }, 403);
      }
      if (intentions.length < 1 || intentions.length > 8) {
        return json({ error: "Choose at least one connection intention before publishing." }, 400);
      }
      if (photos.length < 3) return json({ error: "Add at least 3 photos before appearing in Discover." }, 400);
      const validPhotos = photos.every((url: string) => {
        try {
          const parsed = new URL(url);
          return parsed.hostname === "hbmpbmywwapozrmwsvle.supabase.co" && decodeURIComponent(parsed.pathname).includes("/profile-photos/" + uid + "/");
        } catch { return false; }
      });
      if (!validPhotos) return json({ error: "One or more photos are not valid for this account." }, 400);
      const mainPhoto = photos.includes(p.mainPhotoUrl) ? p.mainPhotoUrl : photos[0];
      const row = {
        user_id: uid,
        display_name: name.slice(0, 80),
        age: ageFromDate(String(p.dob)),
        country: country.slice(0, 80),
        city: city.slice(0, 80),
        bio: String(p.bio || "").trim().slice(0, 500),
        intentions: intentions.slice(0, 8).map((v: unknown) => String(v).slice(0, 60)),
        interests: Array.isArray(p.interests) ? p.interests.slice(0, 11).map((v: unknown) => String(v).slice(0, 60)) : [],
        photo_urls: photos,
        main_photo_url: mainPhoto,
        updated_at: new Date().toISOString()
      };
      const { error } = await supabase.from("discover_profiles").upsert(row, { onConflict: "user_id" });
      if (error) throw error;
      return json({ published: true });
    }
    return json({ error: "Unknown Discover action." }, 400);
  } catch (error) {
    console.error("Discover request failed", error);
    return json({ error: "Could not complete this Discover action. Please try again." }, 500);
  }
});