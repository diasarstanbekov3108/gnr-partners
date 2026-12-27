-- GNR Partners platform foundation.
-- Apply after 20261215_000001_mvp_attribution.sql.
-- This adds tenant isolation, premium portfolio records and a unified lead-event timeline.

create type public.property_status as enum (
  'prospect', 'agreed', 'shoot_scheduled', 'preparing', 'available',
  'viewing', 'reserved', 'rented', 'sold', 'archived'
);

create type public.property_kind as enum ('residential', 'commercial', 'land');
create type public.property_transaction_type as enum ('rent', 'sale', 'investment');

create table public.agencies (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  display_name text not null,
  default_locale text not null default 'tr' check (default_locale in ('tr', 'en', 'ru')),
  timezone text not null default 'Europe/Istanbul',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.agencies (slug, display_name)
values ('gnr-partners', 'GNR Partners')
on conflict (slug) do nothing;

alter table public.profiles add column agency_id uuid references public.agencies(id) on delete restrict;
alter table public.leads add column agency_id uuid references public.agencies(id) on delete restrict;
alter table public.lead_attributions add column agency_id uuid references public.agencies(id) on delete restrict;
alter table public.lead_status_events add column agency_id uuid references public.agencies(id) on delete restrict;
alter table public.kvkk_consent_logs add column agency_id uuid references public.agencies(id) on delete restrict;
alter table public.lead_touch_events add column agency_id uuid references public.agencies(id) on delete restrict;

update public.profiles set agency_id = (select id from public.agencies where slug = 'gnr-partners') where agency_id is null;
update public.leads set agency_id = (select id from public.agencies where slug = 'gnr-partners') where agency_id is null;
update public.lead_attributions a set agency_id = l.agency_id from public.leads l where a.lead_id = l.id and a.agency_id is null;
update public.lead_status_events e set agency_id = l.agency_id from public.leads l where e.lead_id = l.id and e.agency_id is null;
update public.kvkk_consent_logs c set agency_id = l.agency_id from public.leads l where c.lead_id = l.id and c.agency_id is null;
update public.lead_touch_events e set agency_id = l.agency_id from public.leads l where e.lead_id = l.id and e.agency_id is null;

alter table public.profiles alter column agency_id set not null;
alter table public.leads alter column agency_id set not null;
alter table public.lead_attributions alter column agency_id set not null;
alter table public.lead_status_events alter column agency_id set not null;
alter table public.kvkk_consent_logs alter column agency_id set not null;
alter table public.lead_touch_events alter column agency_id set not null;

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete restrict,
  internal_code text not null,
  title text not null,
  status public.property_status not null default 'prospect',
  kind public.property_kind not null default 'residential',
  transaction_type public.property_transaction_type not null default 'rent',
  city text not null,
  district text,
  address_private text,
  bedrooms text,
  gross_area_m2 numeric(10,2),
  price_amount numeric(14,2),
  currency text not null default 'TRY' check (currency in ('TRY', 'USD', 'EUR', 'GBP')),
  description_tr text,
  description_en text,
  description_ru text,
  cover_image_url text,
  gallery jsonb not null default '[]'::jsonb,
  source_url text,
  is_featured boolean not null default false,
  available_from date,
  owner_name_private text,
  owner_contact_private text,
  assigned_agent_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (agency_id, internal_code),
  check (price_amount is null or price_amount >= 0),
  check (jsonb_typeof(gallery) = 'array')
);

create index properties_agency_status_idx on public.properties (agency_id, status, is_featured desc);
create index properties_location_idx on public.properties (agency_id, city, district);
create index leads_agency_created_idx on public.leads (agency_id, created_at desc);

-- A generic timeline supports calls, notes, form submits, offer links and later Telegram delivery.
create table public.lead_events (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete restrict,
  lead_id uuid not null references public.leads(id) on delete restrict,
  property_id uuid references public.properties(id) on delete set null,
  event_type text not null check (event_type in ('created', 'form_submitted', 'contact_attempted', 'note_added', 'status_changed', 'viewing_requested', 'viewing_scheduled', 'offer_sent', 'telegram_notified')),
  actor_profile_id uuid references public.profiles(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (jsonb_typeof(metadata) = 'object')
);
create index lead_events_agency_lead_idx on public.lead_events (agency_id, lead_id, created_at desc);

create trigger agencies_set_updated_at before update on public.agencies for each row execute function public.set_updated_at();
create trigger properties_set_updated_at before update on public.properties for each row execute function public.set_updated_at();

-- Tenant helpers avoid exposing cross-agency rows in RLS expressions.
create or replace function public.current_agency_id()
returns uuid language sql stable security definer set search_path = public as $$
  select agency_id from public.profiles where id = auth.uid() and is_active limit 1;
$$;

create or replace function public.current_agency_can_access(p_agency_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select p_agency_id = public.current_agency_id();
$$;

alter table public.agencies enable row level security;
alter table public.properties enable row level security;
alter table public.lead_events enable row level security;

drop policy if exists "staff read profiles" on public.profiles;
drop policy if exists "staff read leads" on public.leads;
drop policy if exists "staff read attributions" on public.lead_attributions;
drop policy if exists "staff read status history" on public.lead_status_events;
drop policy if exists "staff read consent evidence" on public.kvkk_consent_logs;
drop policy if exists "staff read touch history" on public.lead_touch_events;

create policy "staff read own agency" on public.agencies for select using (id = public.current_agency_id());
create policy "staff read own profiles" on public.profiles for select using (public.current_agency_can_access(agency_id));
create policy "staff read own leads" on public.leads for select using (public.current_agency_can_access(agency_id));
create policy "staff read own attributions" on public.lead_attributions for select using (public.current_agency_can_access(agency_id));
create policy "staff read own status history" on public.lead_status_events for select using (public.current_agency_can_access(agency_id));
create policy "staff read own consent evidence" on public.kvkk_consent_logs for select using (public.current_agency_can_access(agency_id));
create policy "staff read own touch history" on public.lead_touch_events for select using (public.current_agency_can_access(agency_id));
create policy "staff read own properties" on public.properties for select using (public.current_agency_can_access(agency_id));
create policy "staff read own lead events" on public.lead_events for select using (public.current_agency_can_access(agency_id));

-- Public leads are created only through the service-role RPC; all staff writes will go through server actions in the admin phase.
revoke all on table public.agencies, public.properties, public.lead_events from anon, authenticated;

-- Replace the original function so it attaches every new record to the target agency.
-- The original signature has no agency slug. Drop it first rather than creating an overloaded RPC.
drop function if exists public.capture_public_lead(
  text, text, text, text, text, text, public.lead_source_type,
  text, text, text, text, text, text, text, text, boolean
);
create or replace function public.capture_public_lead(
  p_full_name text, p_phone text, p_email text, p_contact_fingerprint text,
  p_locale text, p_message text, p_source_type public.lead_source_type,
  p_utm_source text default null, p_utm_medium text default null, p_utm_campaign text default null,
  p_landing_path text default null, p_referrer_host text default null,
  p_policy_version text default '2026-12-16', p_ip_hash text default null,
  p_user_agent_hash text default null, p_marketing_consent boolean default false,
  p_agency_slug text default 'gnr-partners'
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_lead_id uuid;
  v_agency_id uuid;
  v_window_end timestamptz := now() + interval '180 days';
begin
  select id into v_agency_id from public.agencies where slug = p_agency_slug and is_active;
  if v_agency_id is null then raise exception 'Active agency not found'; end if;
  select id into v_lead_id from public.leads
  where agency_id = v_agency_id and contact_fingerprint = p_contact_fingerprint and attribution_expires_at >= now()
  order by last_touch_at desc limit 1 for update;
  if v_lead_id is null then
    insert into public.leads (agency_id, full_name, phone, email, contact_fingerprint, preferred_locale, message, source_type, attribution_expires_at)
    values (v_agency_id, p_full_name, nullif(p_phone, ''), nullif(p_email, ''), p_contact_fingerprint, p_locale, nullif(p_message, ''), p_source_type, v_window_end)
    returning id into v_lead_id;
    insert into public.lead_status_events (agency_id, lead_id, next_status, note) values (v_agency_id, v_lead_id, 'new', 'Created from public website form');
    insert into public.lead_events (agency_id, lead_id, event_type) values (v_agency_id, v_lead_id, 'created');
  else
    update public.leads set last_touch_at = now() where id = v_lead_id;
    select attribution_expires_at into v_window_end from public.leads where id = v_lead_id;
  end if;
  insert into public.lead_attributions (agency_id, lead_id, source_type, utm_source, utm_medium, utm_campaign, landing_path, referrer_host, attribution_window_ends_at)
  values (v_agency_id, v_lead_id, p_source_type, nullif(p_utm_source, ''), nullif(p_utm_medium, ''), nullif(p_utm_campaign, ''), nullif(p_landing_path, ''), nullif(p_referrer_host, ''), v_window_end);
  insert into public.lead_touch_events (agency_id, lead_id, event_name, source_type, metadata)
  values (v_agency_id, v_lead_id, 'lead_form_submitted', p_source_type, jsonb_build_object('landing_path', p_landing_path));
  insert into public.lead_events (agency_id, lead_id, event_type, metadata)
  values (v_agency_id, v_lead_id, 'form_submitted', jsonb_build_object('landing_path', p_landing_path, 'source_type', p_source_type));
  insert into public.kvkk_consent_logs (agency_id, lead_id, scope, granted, policy_version, locale, ip_hash, user_agent_hash)
  values
    (v_agency_id, v_lead_id, 'privacy_notice', true, p_policy_version, p_locale, p_ip_hash, p_user_agent_hash),
    (v_agency_id, v_lead_id, 'contact_request', true, p_policy_version, p_locale, p_ip_hash, p_user_agent_hash),
    (v_agency_id, v_lead_id, 'marketing', p_marketing_consent, p_policy_version, p_locale, p_ip_hash, p_user_agent_hash);
  return v_lead_id;
end;
$$;

comment on column public.properties.source_url is 'Internal only. Never render third-party classified source URLs on the public site.';
comment on table public.lead_events is 'Unified append-only lead timeline. Keep retention and KVKK notices under counsel review.';
