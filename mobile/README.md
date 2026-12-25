# WITH U — Native mobile app

This folder contains the separate native Android and iOS application. The repository root remains the public information website hosted on GitHub Pages.

## Stack

- Expo SDK 58 (stable) + React Native 0.88 + TypeScript
- Firebase Authentication with persistent native sessions
- Cloud Firestore for member profile data
- Supabase Edge Functions for authenticated profile publishing, discovery, likes/passes, mutual matches, chat, block and report actions
- Supabase Storage `profile-photos` bucket, with uploads authorized by a Firebase ID token
- EAS Build for Android and iOS release builds

## Current app flow

1. Welcome screen with create-account and login options.
2. Email/password registration or login.
3. Email verification is required before onboarding.
4. Profile setup runs one screen at a time: name, date of birth (18+), gender, country/city, lifestyle, interests, bio, photos (minimum 3), and connection intentions.
5. The completed profile is saved to the existing Firestore `users/{uid}` record.
6. The member can explicitly opt in to Discover. Only published profiles appear in the app's discovery feed.
7. Members can pass or like profiles. A mutual like creates a match; only matched members can exchange messages.
8. Members can block or report another profile. Blocking removes the match and prevents further discovery/chat between those members.
9. Chat history can be refreshed manually; realtime messaging and push notifications are not implemented yet.

The app uses the same Firebase project and user collection as the current WITH U website. The Firebase web API key is a public client identifier; never place service-account credentials or Supabase secret/service-role keys in this folder.

## Local development

1. Install Node.js 22.13 or newer.
2. Open a terminal in this folder and run `npm install`.
3. Run `npx expo start` and open the project in a compatible development build.
4. Run `npm run typecheck` to check TypeScript.

Use `npx expo install --fix` if Expo reports package-version mismatches after installation.

## Build

- Android development/preview: `eas build --platform android --profile preview`
- iOS development/preview: `eas build --platform ios --profile preview`
- Store builds: `eas build --platform all --profile production`

The EAS project must be linked to the owner's Expo account before building. Apple Developer and Google Play developer accounts are required for store submission.

## Product boundary

- Public website: product information, how it works, safety, support, privacy, terms, and app-store download links only.
- Mobile app: registration, email verification, step-by-step profile onboarding, opt-in discovery, likes/passes, mutual matches, basic chat, blocking and reporting.

## Before release

This is an in-progress app, not a store-ready dating service. The basic discovery/matching/chat UI is connected, but it still needs end-to-end testing with two real verified accounts on physical Android and iPhone devices. Before public release, finish push notifications, account deletion, photo deletion, moderation/report review operations, final privacy and terms pages, app icon and splash assets, store metadata, age-rating declarations, and full safety testing. Confirm all Supabase Edge Functions are configured with server-side secrets.

The iOS bundle identifier and Android application ID may need to be changed if they are already registered by another developer.
