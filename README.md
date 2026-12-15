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

## HR requests
The **HR** tab lists each month's salaries (worked out in HR from Office Hours: lates, leave, absences, with HR adjustments; Finance confirms, then marks them paid; *Copy list* gives name + amount for the bank), new roles, salary / rate changes and event budgets (Christmas, Diwali, birthdays, get-togethers…) sent from Growfast HR (hr.growfast.agency).
Anyone who can open Finances (team members with Finances access, or emails in `fin_allowed`) can confirm or decline them;
HR is notified in Growfast Teams either way. A banner on the Overview and a badge on the tab show how many are waiting,
and new requests pop up live. Data: `public.hr_payruns`, `public.hr_salaries` and `public.hr_openings` (repo `growfast-teams`, folder `supabase/migrations`).

## Projects (from projects.growfast.agency)
- The **Projects** tab lists every project added on https://projects.growfast.agency (read-only from `public.proj_projects`; finance users can read it through the `proj_select_fin` policy).
- Pricing works from the team: pick who works on it and their hours. Hourly cost = monthly salary ÷ 176 h (freelancers: their hourly cost, saved on the person as `hourly`). Add other costs and a margin, and the price and hourly rate fill in automatically; any amount can still be typed over.
- Set a price per project: fixed price (advance at start, rest at finish), monthly retainer, or hourly (hours × rate), in ₹ or €. Prices are saved in `public.fin_docs`, collection `projfin`, keyed by the project id, so only Finances users ever see them.
- The tab shows expected income for the next 6 months against monthly running costs, and the Overview shows a banner when a new project still needs a price.

## Dropdowns (`gf-select.js`)
Every single-choice `<select>` opens GrowFast's own dropdown list instead of the browser's menu; with more than 10 options the field turns into a search box while it's open. The real `<select>` stays the field (it shows the value, keeps `.value` and fires the usual `input`/`change` events), so app code doesn't change. Add `data-native` to a `<select>` (or a parent) to keep the browser's menu, or `data-search` to always show the search box. The same file is copied into every app folder (Projects, Tasks, Admin, Sales, Finances, Marketing): keep the copies identical and bump the `?v=` on its `<script>` tag when it changes.
