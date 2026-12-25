# WITH U — Native mobile app

This folder contains the separate native Android and iOS application. The repository root remains the public information website hosted on GitHub Pages.

## Stack

- Expo SDK 58 (stable) + React Native 0.88 + TypeScript
- Firebase Authentication with persistent native sessions
- Cloud Firestore for member profile data
- Existing Supabase Edge Function and `profile-photos` bucket for private, authenticated photo uploads
- EAS Build for Android and iOS release builds

## Current app flow

1. Welcome screen with create-account and login options.
2. Email/password registration or login.
3. Email verification is required before onboarding.
4. Profile setup runs one screen at a time: name, date of birth (18+), gender, country/city, lifestyle, interests, bio, photos (minimum 3), and connection intentions.
5. The completed profile is saved to the existing Firestore `users/{uid}` record. Profiles remain undiscoverable until the member explicitly opts in (the discover module is a later phase).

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
- Mobile app: registration, email verification, step-by-step profile onboarding, discovery, likes, mutual matches, messaging, profile settings, blocking and reporting.

## Before release

This is an in-progress app foundation, not a store-ready dating service. Before public release, finish discovery/matching/chat, push notifications, account deletion, privacy and terms pages, moderation/report review operations, safety testing, app icon and splash assets, store metadata, age-rating declarations, and production backend rules. Test photo upload and email verification on physical Android and iPhone devices. The current Supabase upload function must be deployed and configured with its server-side secret.

The iOS bundle identifier and Android application ID may need to be changed if they are already registered by another developer.
