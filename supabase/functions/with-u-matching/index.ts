import { createClient } from "npm:@supabase/supabase-js@2.89.0";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://chauhan504-oss.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const firebaseKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) return json({ error: "Please log in again." }, 401);
    const { payload } = await jwtVerify(token, firebaseKeys, {
      issuer: "https://securetoken.google.com/with-u-cde23",
      audience: "with-u-cde23",
    });
    const uid = String(payload.sub || "");
    if (!uid || payload.firebase === undefined || payload.email_verified !== true) return json({ error: "Verified account required." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
    const secretKey = secretKeys ? JSON.parse(secretKeys).default : Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !secretKey) return json({ error: "Matching service is not configured." }, 503);
    const db = createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await req.json();
    const target = String(body.target_id || "");
    const blockedBetween = async (other: string) => {
      const { data, error } = await db.from("user_blocks").select("id").or("and(blocker_id.eq." + uid + ",blocked_id.eq." + other + "),and(blocker_id.eq." + other + ",blocked_id.eq." + uid + ")").limit(1);
      if (error) throw error;
      return !!data?.length;
    };
    const getMatch = async (matchId: string) => {
      const { data, error } = await db.from("matches").select("id,user_one,user_two").eq("id", matchId).maybeSingle();
      if (error) throw error;
      if (!data || (data.user_one !== uid && data.user_two !== uid)) throw new Error("This conversation is not available.");
      if (await blockedBetween(data.user_one === uid ? data.user_two : data.user_one)) throw new Error("This conversation is no longer available.");
      return data;
    };

    if (body.action === "like" || body.action === "pass") {
      if (!target || target === uid) return json({ error: "Invalid profile." }, 400);
      const { data: ownProfile, error: ownProfileError } = await db.from("discover_profiles").select("user_id").eq("user_id", uid).maybeSingle();
      if (ownProfileError) throw ownProfileError;
      if (!ownProfile) return json({ error: "Publish your completed profile before liking other members." }, 403);
      if (await blockedBetween(target)) return json({ error: "This profile is unavailable." }, 404);
      const { data: profile, error: profileError } = await db.from("discover_profiles").select("user_id").eq("user_id", target).maybeSingle();
      if (profileError) throw profileError;
      if (!profile) return json({ error: "This profile is no longer available." }, 404);
      if (body.action === "pass") {
        const { error } = await db.from("profile_passes").upsert({ from_user_id: uid, to_user_id: target }, { onConflict: "from_user_id,to_user_id" });
        if (error) throw error;
        return json({ passed: true });
      }
      const { error: likeError } = await db.from("profile_likes").upsert({ from_user_id: uid, to_user_id: target }, { onConflict: "from_user_id,to_user_id" });
      if (likeError) throw likeError;
      const { data: reciprocal, error: reciprocalError } = await db.from("profile_likes").select("id").eq("from_user_id", target).eq("to_user_id", uid).maybeSingle();
      if (reciprocalError) throw reciprocalError;
      if (!reciprocal) return json({ liked: true, matched: false });
      const [userOne, userTwo] = [uid, target].sort();
      const { data: match, error: matchError } = await db.from("matches").upsert({ user_one: userOne, user_two: userTwo }, { onConflict: "user_one,user_two" }).select("id,user_one,user_two,created_at").single();
      if (matchError) throw matchError;
      const { data: profiles, error: profilesError } = await db.from("discover_profiles").select("user_id,display_name,age,city,country,main_photo_url").in("user_id", [uid,target]);
      if (profilesError) throw profilesError;
      return json({ liked: true, matched: true, match, profiles: profiles || [] });
    }

    if (body.action === "matches") {
      const { data: rows, error } = await db.from("matches").select("id,user_one,user_two,created_at").or("user_one.eq." + uid + ",user_two.eq." + uid).order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      const valid = [];
      for (const row of rows || []) {
        const other = row.user_one === uid ? row.user_two : row.user_one;
        if (!(await blockedBetween(other))) valid.push({ ...row, other_user_id: other });
      }
      const ids = valid.map(row => row.other_user_id);
      const { data: profiles, error: pError } = ids.length ? await db.from("discover_profiles").select("user_id,display_name,age,city,country,main_photo_url").in("user_id", ids) : { data: [], error: null };
      if (pError) throw pError;
      return json({ matches: valid.map(row => ({ ...row, profile: (profiles || []).find(p => p.user_id === row.other_user_id) || null })) });
    }

    if (body.action === "messages") {
      const match = await getMatch(String(body.match_id || ""));
      const { data, error } = await db.from("match_messages").select("id,match_id,sender_id,body,created_at").eq("match_id", match.id).order("created_at", { ascending: true }).limit(200);
      if (error) throw error;
      return json({ messages: data || [] });
    }

    if (body.action === "send_message") {
      const match = await getMatch(String(body.match_id || ""));
      const message = String(body.message || "").trim();
      if (!message || message.length > 2000) return json({ error: "Message must be between 1 and 2,000 characters." }, 400);
      const { data, error } = await db.from("match_messages").insert({ match_id: match.id, sender_id: uid, body: message }).select("id,match_id,sender_id,body,created_at").single();
      if (error) throw error;
      return json({ message: data });
    }

    if (body.action === "block") {
      if (!target || target === uid) return json({ error: "Invalid profile." }, 400);
      const { error } = await db.from("user_blocks").upsert({ blocker_id: uid, blocked_id: target }, { onConflict: "blocker_id,blocked_id" });
      if (error) throw error;
      const [a,b] = [uid,target].sort();
      const { data: pairMatches, error: matchReadError } = await db.from("matches")
        .select("id").eq("user_one",a).eq("user_two",b);
      if (matchReadError) throw matchReadError;
      const matchIds = (pairMatches || []).map((row: {id:string}) => row.id);
      if (matchIds.length) {
        const { error: messageDeleteError } = await db.from("match_messages").delete().in("match_id",matchIds);
        if (messageDeleteError) throw messageDeleteError;
      }
      const { error: matchDeleteError } = await db.from("matches").delete().eq("user_one",a).eq("user_two",b);
      if (matchDeleteError) throw matchDeleteError;
      const pairFilter = "and(from_user_id.eq." + uid + ",to_user_id.eq." + target + "),and(from_user_id.eq." + target + ",to_user_id.eq." + uid + ")";
      const { error: likesDeleteError } = await db.from("profile_likes").delete().or(pairFilter);
      if (likesDeleteError) throw likesDeleteError;
      const { error: passesDeleteError } = await db.from("profile_passes").delete().or(pairFilter);
      if (passesDeleteError) throw passesDeleteError;
      return json({ blocked: true });
    }

    if (body.action === "report") {
      if (!target || target === uid) return json({ error: "Invalid profile." }, 400);
      const reason = String(body.reason || "").trim().slice(0,1000);
      if (reason.length < 3) return json({ error: "Please provide a short reason." }, 400);
      const { error } = await db.from("user_reports").insert({ reporter_id: uid, reported_id: target, reason });
      if (error) throw error;
      return json({ reported: true });
    }

    return json({ error: "Unknown matching action." }, 400);
  } catch (error) {
    console.error("WITH U matching request failed", error);
    return json({ error: error instanceof Error ? error.message : "Could not complete this action. Please try again." }, 400);
  }
});