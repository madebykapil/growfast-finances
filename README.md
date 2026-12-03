# Growfast Finances

Private finance ledger for Growfast Digital Studio, served at https://finances.growfast.agency.

- Static single page (`index.html`), no build step. Vercel deploys on every push to `main`.
- Login and data: Supabase project **growfast-teams**. Data lives in `public.fin_docs` (collection, id, jsonb data).
- Access: only emails listed in `public.fin_allowed` can read or write (row-level security via `fin_is_allowed()`). To add someone, run in the Supabase SQL editor:
  `insert into public.fin_allowed(email) values ('name@example.com');`
- The publishable Supabase key in `index.html` is safe to ship; security comes from the RLS policies.

## Adding the accountant (or anyone)
1. Add their email in the Supabase SQL editor:
   `insert into public.fin_allowed(email) values ('accountant@example.com');`
2. They open https://finances.growfast.agency, choose **Create account** with that exact email, confirm the email and sign in.
3. Every change anyone makes is recorded in `public.fin_activity` and shown under **Recent changes** on the Overview.
