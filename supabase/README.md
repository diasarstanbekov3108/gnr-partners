# GNR Partners — Supabase MVP

1. Create a new Supabase project in the GNR Partners organisation.
2. In **SQL Editor**, run the migrations in filename order:
   - `migrations/20261215_000001_mvp_attribution.sql`
   - `migrations/20261216_000002_agencies_properties.sql`
3. Copy `.env.example` to `.env.local` and fill the project URL, server-only service-role key and a unique long `LEAD_FINGERPRINT_SECRET`.
4. Restart `npm run dev`.

Never expose `SUPABASE_SERVICE_ROLE_KEY` in browser code or commit `.env.local`.

The first migration provides a 180-day attribution window. A repeat submission during the active window adds a new attribution/touch event to the existing lead. A submission after it expires creates a new lead record. Consent evidence stores salted hashes of IP/user-agent rather than the raw values.

The second migration creates the initial `gnr-partners` agency, premium `properties`, a unified `lead_events` timeline and agency-scoped RLS policies. `properties.source_url` is intentionally staff-only; the public site must never render external classifieds links.
