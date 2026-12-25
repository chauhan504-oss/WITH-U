import { createClient } from "npm:@supabase/supabase-js@2.89.0";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://chauhan504-oss.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});
const firebaseKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const authorization = req.headers.get("Authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return json({ error: "Please log in again." }, 401);
    const { payload } = await jwtVerify(token, firebaseKeys, {
      issuer: "https://securetoken.google.com/with-u-cde23",
      audience: "with-u-cde23",
    });
    const uid = String(payload.sub || "");
    if (!uid || payload.firebase === undefined || payload.email_verified !== true) {
      return json({ error: "A verified account is required." }, 401);
    }

    // Destructive account erasure requires a recent Firebase reauthentication.
    const authTime = Number(payload.auth_time || 0);
    const now = Math.floor(Date.now() / 1000);
    if (!authTime || authTime > now + 60 || now - authTime > 5 * 60) {
      return json({ error: "For your security, sign in again before deleting your account." }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
    const secretKey = secretKeys ? JSON.parse(secretKeys).default : Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !secretKey) return json({ error: "Account deletion service is not configured." }, 503);
    const db = createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await req.json();
    if (body.action !== "delete") return json({ error: "Unknown account action." }, 400);

    const { data: ownedMatches, error: matchReadError } = await db.from("matches")
      .select("id").or("user_one.eq." + uid + ",user_two.eq." + uid);
    if (matchReadError) throw matchReadError;
    const matchIds = (ownedMatches || []).map((row: {id:string}) => row.id);
    if (matchIds.length) {
      const { error } = await db.from("match_messages").delete().in("match_id", matchIds);
      if (error) throw error;
    }

    const deletions = await Promise.all([
      db.from("matches").delete().or("user_one.eq." + uid + ",user_two.eq." + uid),
      db.from("profile_likes").delete().or("from_user_id.eq." + uid + ",to_user_id.eq." + uid),
      db.from("profile_passes").delete().or("from_user_id.eq." + uid + ",to_user_id.eq." + uid),
      db.from("user_blocks").delete().or("blocker_id.eq." + uid + ",blocked_id.eq." + uid),
      db.from("user_reports").delete().eq("reporter_id", uid),
      db.from("user_reports").delete().eq("reported_id", uid),
      db.from("discover_profiles").delete().eq("user_id", uid),
    ]);
    const failed = deletions.find((result: any) => result.error);
    if (failed?.error) throw failed.error;

    // Paginate so accounts with more than 1,000 stored images are not left partially erased.
    const storage = db.storage.from("profile-photos");
    const paths: string[] = [];
    const pageSize = 1000;
    for (let offset = 0; ; offset += pageSize) {
      const { data: objects, error } = await storage.list(uid, { limit: pageSize, offset });
      if (error) throw error;
      const page = objects || [];
      paths.push(...page.filter((item: any) => item.name && item.id).map((item: any) => uid + "/" + item.name));
      if (page.length < pageSize) break;
    }
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await storage.remove(paths.slice(i, i + 100));
      if (error) throw error;
    }

    return json({ deleted: true, removedPhotos: paths.length });
  } catch (error) {
    console.error("WITH U account deletion failed", error);
    return json({ error: "Could not securely delete the account data. Please try again." }, 500);
  }
});
