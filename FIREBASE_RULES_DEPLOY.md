# Deploy WITH U Firestore rules

The repository contains the Firestore rules used by the mobile app. Automated emulator tests do **not** publish these rules to Firebase.

## Deploy from a computer

1. Install Node.js, then install the Firebase CLI:
   `npm install -g firebase-tools`
2. Sign in to the Google account that owns the WITH U Firebase project:
   `firebase login`
3. From the repository root, deploy only the Firestore rules:
   `firebase deploy --only firestore:rules --project with-u-cde23`
4. Open Firebase Console → project **with-u-cde23** → Firestore Database → Rules and confirm the published rules match `firestore.rules`.

## Or deploy in Firebase Console

1. Open Firebase Console and select project **with-u-cde23**.
2. Open Firestore Database → Rules.
3. Replace the editor contents with the complete contents of the repository's `firestore.rules` file.
4. Select **Publish**.

## Important

- Do not deploy rules from an old local copy.
- These rules let a verified member read and write only their own profile document.
- A completed profile must contain adult age data and the required profile fields; discovery visibility remains locked to `false` in Firestore.
- Matching, chat, blocks, and reports remain server-side through the Firebase-token-verified Supabase Edge Functions.
- The emulator tests validate the rules locally in GitHub Actions; they do not prove that production Firebase has received them.
