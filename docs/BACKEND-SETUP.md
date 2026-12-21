# PLASMA 2.0 backend setup

This project must use its own Supabase project. Do not reuse the legacy PLASMA project's database or credentials.

## 1. Create the database
1. Create a separate Supabase project with appropriate adult guidance for account and project administration.
2. Open that project's SQL Editor.
3. Run `supabase/migrations/202612210001_plasma_foundation.sql`.
4. Confirm the tables exist and Row Level Security is enabled on every public table.

## 2. Configure the web client
1. Copy `.env.example` to `.env.local`.
2. Add the new project's Project URL as `VITE_SUPABASE_URL`.
3. Add its publishable/anon client key as `VITE_SUPABASE_ANON_KEY`.
4. Never use the service-role key in the app, repository, screenshots, or chat.
5. Restart the dev server after changing environment variables.

## 3. Current security model
- New listings and communities start as pending.
- Only staff roles can approve or reject submissions.
- Enquiries are visible only to their participants and staff.
- Community posts require membership in an approved community.
- Reports are private to the reporter and staff.
- Account type is a profile label, not proof of identity or business verification.

## 4. Important limitations
The schema is a starting foundation, not a completed production security review. Before public launch, review all RLS policies, add rate limits and abuse controls, validate uploaded media storage policies, and test with separate member/provider/moderator accounts. Staff roles must be assigned through a trusted administrative process, never from the client.

No live payments, wallets, financial ledgers or payouts are implemented. Keep any future payment work in sandbox mode and under appropriate adult supervision.
