# WITH U — secure profile photo upload

The website keeps Firebase Authentication. A Supabase Edge Function verifies each Firebase ID token before it uses the Supabase service-role key to write a photo. The service-role key is only stored as a server-side Supabase secret; never add it to app.js or any public file.

## One-time Supabase setup

1. In Supabase Dashboard, open **Storage** and create a bucket named `profile-photos`.
2. Set the bucket to **Public** so profile images can be displayed. Uploads are still performed only by the authenticated Edge Function.
3. Open **Project Settings → API → Project API keys** and copy the **service_role** key. Keep it private.
4. Open **Edge Functions** and deploy the function named `upload-profile-photo` using the source in `supabase/functions/upload-profile-photo/index.ts`. The Supabase CLI deployment command is:
   `supabase functions deploy upload-profile-photo --project-ref hbmpbmywwapozrmwsvle`
5. Set the function secrets (replace the placeholder with the service_role key from your dashboard):
   `supabase secrets set SUPABASE_URL=https://hbmpbmywwapozrmwsvle.supabase.co SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY --project-ref hbmpbmywwapozrmwsvle`

The project config disables Supabase's built-in JWT check for this function because the browser sends a Firebase ID token. The function itself validates that token against Google's Firebase signing keys, issuer and project audience before accepting an upload.

## Limits

- JPG, PNG and WebP only; maximum 5 MB per photo.
- The profile editor allows up to 6 photos and shows the 3-photo minimum.
- Firebase login and existing profile data remain unchanged.
