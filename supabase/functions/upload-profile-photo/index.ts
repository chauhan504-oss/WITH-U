import { createClient } from "npm:@supabase/supabase-js@2.89.0";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://chauhan504-oss.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const firebaseKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  try {
    const authorization = req.headers.get("Authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return json({ error: "Please log in again and retry." }, 401);

    const { payload } = await jwtVerify(token, firebaseKeys, {
      issuer: "https://securetoken.google.com/with-u-cde23",
      audience: "with-u-cde23",
    });
    const uid = String(payload.sub || "");
    if (!uid || payload.firebase === undefined || payload.email_verified !== true) return json({ error: "Invalid or unverified account token." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
    const secretKey = secretKeys ? JSON.parse(secretKeys).default : Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !secretKey) return json({ error: "Photo storage is not configured yet." }, 503);
    const supabase = createClient(supabaseUrl, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    if (req.headers.get("content-type")?.includes("application/json")) {
      const body = await req.json();
      if (body.action !== "delete" || typeof body.path !== "string") return json({ error: "Invalid photo action." }, 400);
      const path = body.path;
      if (!path.startsWith(uid + "/") || path.includes("..") || path.startsWith("/")) return json({ error: "You can only delete your own photos." }, 403);
      const { error } = await supabase.storage.from("profile-photos").remove([path]);
      if (error) {
        console.error("Storage delete failed", error.message);
        return json({ error: "Could not delete this photo. Please try again." }, 500);
      }
      return json({ deleted: true });
    }

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return json({ error: "Choose an image to upload." }, 400);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return json({ error: "Only JPG, PNG and WebP images are accepted." }, 415);
    }
    if (file.size < 1 || file.size > 5 * 1024 * 1024) {
      return json({ error: "Each image must be no larger than 5 MB." }, 413);
    }

    const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
    const objectPath = `${uid}/${crypto.randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from("profile-photos").upload(objectPath, file, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false,
    });
    if (error) {
      console.error("Storage upload failed", error.message);
      return json({ error: "Could not save this photo. Please try again." }, 500);
    }

    const { data } = supabase.storage.from("profile-photos").getPublicUrl(objectPath);
    return json({ publicUrl: data.publicUrl });
  } catch (error) {
    console.error("Photo upload request rejected", error);
    return json({ error: "Your session could not be verified. Please log in again." }, 401);
  }
});
