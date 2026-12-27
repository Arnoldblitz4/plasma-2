# PULSE

**Connect. Create. Discover.**

PULSE is an independent community and services platform published by KIMULI Technologies. This repository is separate from the legacy `Arnoldblitz4/plasma2` repository.

## Product areas

- Home and Discover: browse approved services and communities.
- Marketplace: publish service listings and send enquiries.
- Communities: join approved groups, read feeds and publish posts.
- Workspace: manage received and sent service enquiries.
- Profiles: manage display name, username, bio and avatar.
- Trust and safety: report content, block members, accept community terms and submit account-deletion requests.
- Notifications: in-app alerts for new service enquiries, enquiry status changes and community posts.

## Technology

React 18, TypeScript, Vite, Supabase and Capacitor 6 for Android packaging.

## Local development

```bash
npm install
npm run dev
```

## Production web build

```bash
npm run build
```

## Android debug build

```bash
npm run android:init
npm run android:sync
``

The GitHub Actions workflow also builds a debug APK artifact. A debug APK is for testing, not Play Store distribution. A signed release build and Android target-SDK verification are still required before publishing.

## Supabase setup

Use a dedicated PULSE Supabase project. Apply migrations in this order:

1. `supabase/migrations/202612210001_plasma_foundation.sql`
2. `supabase/migrations/202612250001_pulse_community_counts.sql`
3. `supabase/migrations/202612250002_pulse_trust_safety.sql`
4. `supabase/migrations/202612270001_pulse_notifications.sql`
5. `supabase/migrations/202612270002_pulse_rls_hardening.sql`

Set the GitHub Actions repository secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the project URL and publishable/anon key. The URL must be the project root, without `/rest/v1/`.

Only public client configuration belongs in the frontend. Never commit service-role keys, private API keys, passwords, signing credentials or one-time codes.

## Release readiness

The current app has working implementation for authentication, profiles, approved marketplace listings, service enquiries, community membership and posts, moderation/reporting controls, blocking, and in-app notifications. These features still require live Supabase testing with separate member/provider accounts.

Important remaining release work:

- Apply and verify all migrations in the dedicated Supabase project.
- Test registration, password recovery, listing approval, enquiries, community membership, reports, blocks and notifications using separate accounts.
- Implement and verify actual account deletion; the current in-app flow submits a request and does not delete an account.
- Configure and test Google OAuth, including Android redirect/deep-link handling.
- Add push notifications if required; the current notification centre is in-app only.
- Complete privacy policy, terms, age-appropriate safeguards and moderation procedures.
- Review dependency vulnerabilities and update packages without forcing breaking upgrades.
- Configure Android target API requirements, signing and a release AAB before Play Store publication.
- Keep billing and premium checkout disabled until a compliant, adult-supervised payment setup has been reviewed and tested.

Payment and premium screens must remain non-transactional until that setup is complete.
