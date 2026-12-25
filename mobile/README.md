# WITH U — Native mobile app

This folder is the separate native Android and iOS application. The repository root remains the public information website hosted on GitHub Pages.

## Technology

- Expo SDK 58 (stable) with React Native
- TypeScript
- Existing Firebase Authentication / Firestore user records
- Existing Supabase Edge Functions and profile photo storage, after their native-app compatibility and security are verified
- EAS Build for Android and iOS release builds

## Local development

1. Install Node.js 22.13 or newer.
2. From this folder run `npm install`.
3. Run `npx expo start` and use a development build or a compatible Expo Go version.

## Product boundary

- Public website: product information, how it works, safety, support, privacy, terms, and app-store download links only.
- Mobile app: registration, email verification, step-by-step profile onboarding, discovery, likes, mutual matches, messaging, profile settings, blocking and reporting.

## Build phases

1. Native app foundation and design system.
2. Firebase sign-up/login and email verification.
3. One-screen-at-a-time profile onboarding with an 18+ age gate.
4. Profile photo upload and preferences.
5. Real-user discovery, likes and mutual matching.
6. Chat, notifications, safety/reporting and account deletion.
7. Privacy policy, terms, moderation operations, store assets and release testing.
8. Google Play and Apple App Store submission.

Do not submit this starter shell to either store. Before release, configure the final app icon, splash assets, privacy disclosures, support URLs, store metadata, account deletion, moderation flows, and verified production backend rules. The iOS bundle identifier and Android application ID may need to be changed if they are already registered by another developer.
