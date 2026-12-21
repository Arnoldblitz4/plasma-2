# KIMULI Nexus

**Connect. Create. Grow.**

A clean rebuild of KIMULI Nexus as a hybrid community and services platform. This repository is independent from the original `Arnoldblitz4/plasma2` repository.

## Product areas
- Home: personalised discovery and updates
- Discover: people, creators and businesses
- Marketplace: service discovery and enquiries
- Communities: interest groups and discussions
- Workspace: storefront and professional tools

## Stack
React 18 + TypeScript + Vite; Capacitor 6 for Android packaging; GitHub Actions for build verification.

## Local development
```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
```

## Android
After installing Android Studio and the Android SDK, run `npm run android:init` then `npm run android:sync`.

## Configuration
Copy `.env.example` to `.env.local` when the Supabase project is ready. Only public client configuration belongs in the frontend. Never commit service-role keys, private API keys, passwords or signing credentials.

## Current status
The first milestone is a responsive UI prototype. Authentication, persistent data, moderation, messaging and admin tools are not yet connected. Payment screens must remain non-transactional until a suitable supervised setup is in place.
