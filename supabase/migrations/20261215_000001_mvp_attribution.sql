-- GNR Partners MVP: CRM, attribution, 180-day ownership and KVKK consent evidence.
-- Run this migration in Supabase SQL Editor or through the Supabase CLI.

create extension if not exists pgcrypto;

create type public.app_role as enum ('super_admin', 'partner', 'manager', 'agent');
create type public.lead_source_type as enum (
  'website_widget', 'pdf_presentation', 'internal_matching', 'organic', 'referral', 'manual'
);
create type public.lead_status as enum (
  'new', 'contacted', 'qualified', 'in_progress', 'viewing', 'contract_signed', 'closed_won', 'closed_lost'
);
create type public.consent_scope as enum ('privacy_notice', 'contact_request', 'marketing');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.app_role not null default 'agent',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  email text,
  contact_fingerprint text not null,
  preferred_locale text not null default 'tr' check (preferred_locale in ('tr', 'en', 'ru')),
  message text,
  status public.lead_status not null default 'new',
  source_type public.lead_source_type not null,
  first_touch_at timestamptz not null default now(),
  last_touch_at timestamptz not null default now(),
  attribution_expires_at timestamptz not null,
  assigned_agent_id uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz,
  estimated_commission numeric(14,2),
  final_deal_amount numeric(14,2),
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (phone is not null or email is not null)
);
create index leads_contact_fingerprint_last_touch_idx on public.leads (contact_fingerprint, last_touch_at desc);
create index leads_attribution_expiry_idx on public.leads (attribution_expires_at);
create index leads_assigned_agent_idx on public.leads (assigned_agent_id, status);

-- This is append-only proof of where a lead came from. No update/delete policies are created.
create table public.lead_attributions (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete restrict,
  source_type public.lead_source_type not null,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  landing_path text,
  referrer_host text,
  is_system_generated boolean not null default true,
  attribution_window_ends_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index lead_attributions_lead_created_idx on public.lead_attributions (lead_id, created_at desc);

-- Every status / ownership change is historical evidence for the revenue-share report.
create table public.lead_status_events (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete restrict,
  previous_status public.lead_status,
  next_status public.lead_status not null,
  assigned_agent_id uuid references public.profiles(id) on delete set null,
  note text,
  changed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index lead_status_events_lead_created_idx on public.lead_status_events (lead_id, created_at desc);

-- Limited technical evidence for consent. Store salted hashes, never raw IP or user agent.
create table public.kvkk_consent_logs (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete restrict,
  scope public.consent_scope not null,
  granted boolean not null,
  policy_version text not null,
  locale text not null check (locale in ('tr', 'en', 'ru')),
  collection_method text not null default 'website_form',
  ip_hash text,
  user_agent_hash text,
  created_at timestamptz not null default now()
);
create index kvkk_consent_logs_lead_created_idx on public.kvkk_consent_logs (lead_id, created_at desc);

-- Extra interactions (offer views, calculator completions, later WhatsApp events) are kept separately.
create table public.lead_touch_events (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete restrict,
  event_name text not null,
  source_type public.lead_source_type not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index lead_touch_events_lead_created_idx on public.lead_touch_events (lead_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger leads_set_updated_at before update on public.leads for each row execute function public.set_updated_at();

-- Service-only RPC. It either reuses the latest active 180-day attribution record,
-- or opens a fresh lead after the exclusivity window has passed.
create or replace function public.capture_public_lead(
  p_full_name text,
  p_phone text,
  p_email text,
  p_contact_fingerprint text,
  p_locale text,
  p_message text,
  p_source_type public.lead_source_type,
  p_utm_source text default null,
  p_utm_medium text default null,
  p_utm_campaign text default null,
  p_landing_path text default null,
  p_referrer_host text default null,
  p_policy_version text default '2026-12-15',
  p_ip_hash text default null,
  p_user_agent_hash text default null,
  p_marketing_consent boolean default false
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_lead_id uuid;
  v_window_end timestamptz := now() + interval '180 days';
begin
  select id into v_lead_id
  from public.leads
  where contact_fingerprint = p_contact_fingerprint
    and attribution_expires_at >= now()
  order by last_touch_at desc
  limit 1
  for update;

  if v_lead_id is null then
    insert into public.leads (
      full_name, phone, email, contact_fingerprint, preferred_locale, message,
      source_type, attribution_expires_at
    ) values (
      p_full_name, nullif(p_phone, ''), nullif(p_email, ''), p_contact_fingerprint,
      p_locale, nullif(p_message, ''), p_source_type, v_window_end
    ) returning id into v_lead_id;

    insert into public.lead_status_events (lead_id, next_status, note)
    values (v_lead_id, 'new', 'Created from public website form');
  else
    update public.leads set last_touch_at = now() where id = v_lead_id;
    select attribution_expires_at into v_window_end from public.leads where id = v_lead_id;
  end if;

  insert into public.lead_attributions (
    lead_id, source_type, utm_source, utm_medium, utm_campaign,
    landing_path, referrer_host, attribution_window_ends_at
  ) values (
    v_lead_id, p_source_type, nullif(p_utm_source, ''), nullif(p_utm_medium, ''),
    nullif(p_utm_campaign, ''), nullif(p_landing_path, ''), nullif(p_referrer_host, ''), v_window_end
  );
  insert into public.lead_touch_events (lead_id, event_name, source_type, metadata)
  values (v_lead_id, 'lead_form_submitted', p_source_type, jsonb_build_object('landing_path', p_landing_path));
  insert into public.kvkk_consent_logs (lead_id, scope, granted, policy_version, locale, ip_hash, user_agent_hash)
  values
    (v_lead_id, 'privacy_notice', true, p_policy_version, p_locale, p_ip_hash, p_user_agent_hash),
    (v_lead_id, 'contact_request', true, p_policy_version, p_locale, p_ip_hash, p_user_agent_hash),
    (v_lead_id, 'marketing', p_marketing_consent, p_policy_version, p_locale, p_ip_hash, p_user_agent_hash);
  return v_lead_id;
end;
$$;
revoke all on function public.capture_public_lead from public, anon, authenticated;
grant execute on function public.capture_public_lead to service_role;

create or replace function public.is_gnr_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and is_active);
$$;

alter table public.profiles enable row level security;
alter table public.leads enable row level security;
alter table public.lead_attributions enable row level security;
alter table public.lead_status_events enable row level security;
alter table public.kvkk_consent_logs enable row level security;
alter table public.lead_touch_events enable row level security;

create policy "staff read profiles" on public.profiles for select using (public.is_gnr_staff());
create policy "staff read leads" on public.leads for select using (public.is_gnr_staff());
create policy "staff read attributions" on public.lead_attributions for select using (public.is_gnr_staff());
create policy "staff read status history" on public.lead_status_events for select using (public.is_gnr_staff());
create policy "staff read consent evidence" on public.kvkk_consent_logs for select using (public.is_gnr_staff());
create policy "staff read touch history" on public.lead_touch_events for select using (public.is_gnr_staff());

comment on table public.lead_attributions is 'Append-only source evidence used for revenue-share reports.';
comment on table public.kvkk_consent_logs is 'Append-only KVKK consent evidence. Review retention period with Turkish counsel.';
