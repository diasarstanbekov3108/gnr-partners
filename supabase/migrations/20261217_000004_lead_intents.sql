-- Separate the two public business flows without creating a separate CRM.
alter table public.leads
  add column if not exists lead_intent text not null default 'general'
    check (lead_intent in ('general', 'residence_request', 'property_owner')),
  add column if not exists lead_context jsonb not null default '{}'::jsonb
    check (jsonb_typeof(lead_context) = 'object');

create index if not exists leads_agency_intent_created_idx
  on public.leads (agency_id, lead_intent, created_at desc);

drop function if exists public.capture_public_lead(
  text, text, text, text, text, text, public.lead_source_type,
  text, text, text, text, text, text, text, text, boolean, text
);

create function public.capture_public_lead(
  p_full_name text, p_phone text, p_email text, p_contact_fingerprint text,
  p_locale text, p_message text, p_source_type public.lead_source_type,
  p_utm_source text default null, p_utm_medium text default null, p_utm_campaign text default null,
  p_landing_path text default null, p_referrer_host text default null,
  p_policy_version text default '2026-12-17', p_ip_hash text default null,
  p_user_agent_hash text default null, p_marketing_consent boolean default false,
  p_agency_slug text default 'gnr-partners',
  p_lead_intent text default 'general', p_lead_context jsonb default '{}'::jsonb
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_lead_id uuid;
  v_agency_id uuid;
  v_window_end timestamptz := now() + interval '180 days';
begin
  if p_lead_intent not in ('general', 'residence_request', 'property_owner') then
    raise exception 'Invalid lead intent';
  end if;
  if jsonb_typeof(coalesce(p_lead_context, '{}'::jsonb)) <> 'object' then
    raise exception 'Lead context must be a JSON object';
  end if;

  select id into v_agency_id from public.agencies where slug = p_agency_slug and is_active;
  if v_agency_id is null then raise exception 'Active agency not found'; end if;
  select id into v_lead_id from public.leads
  where agency_id = v_agency_id and contact_fingerprint = p_contact_fingerprint and attribution_expires_at >= now()
  order by last_touch_at desc limit 1 for update;

  if v_lead_id is null then
    insert into public.leads (agency_id, full_name, phone, email, contact_fingerprint, preferred_locale, message, source_type, attribution_expires_at, lead_intent, lead_context)
    values (v_agency_id, p_full_name, nullif(p_phone, ''), nullif(p_email, ''), p_contact_fingerprint, p_locale, nullif(p_message, ''), p_source_type, v_window_end, p_lead_intent, coalesce(p_lead_context, '{}'::jsonb))
    returning id into v_lead_id;
    insert into public.lead_status_events (agency_id, lead_id, next_status, note) values (v_agency_id, v_lead_id, 'new', 'Created from public website form');
    insert into public.lead_events (agency_id, lead_id, event_type, metadata) values (v_agency_id, v_lead_id, 'created', jsonb_build_object('intent', p_lead_intent));
  else
    update public.leads set last_touch_at = now(), lead_intent = p_lead_intent, lead_context = coalesce(p_lead_context, '{}'::jsonb) where id = v_lead_id;
    select attribution_expires_at into v_window_end from public.leads where id = v_lead_id;
  end if;

  insert into public.lead_attributions (agency_id, lead_id, source_type, utm_source, utm_medium, utm_campaign, landing_path, referrer_host, attribution_window_ends_at)
  values (v_agency_id, v_lead_id, p_source_type, nullif(p_utm_source, ''), nullif(p_utm_medium, ''), nullif(p_utm_campaign, ''), nullif(p_landing_path, ''), nullif(p_referrer_host, ''), v_window_end);
  insert into public.lead_touch_events (agency_id, lead_id, event_name, source_type, metadata)
  values (v_agency_id, v_lead_id, 'lead_form_submitted', p_source_type, jsonb_build_object('landing_path', p_landing_path, 'intent', p_lead_intent));
  insert into public.lead_events (agency_id, lead_id, event_type, metadata)
  values (v_agency_id, v_lead_id, 'form_submitted', jsonb_build_object('landing_path', p_landing_path, 'source_type', p_source_type, 'intent', p_lead_intent));
  insert into public.kvkk_consent_logs (agency_id, lead_id, scope, granted, policy_version, locale, ip_hash, user_agent_hash)
  values
    (v_agency_id, v_lead_id, 'privacy_notice', true, p_policy_version, p_locale, p_ip_hash, p_user_agent_hash),
    (v_agency_id, v_lead_id, 'contact_request', true, p_policy_version, p_locale, p_ip_hash, p_user_agent_hash),
    (v_agency_id, v_lead_id, 'marketing', p_marketing_consent, p_policy_version, p_locale, p_ip_hash, p_user_agent_hash);
  return v_lead_id;
end;
$$;

revoke all on function public.capture_public_lead(
  text, text, text, text, text, text, public.lead_source_type,
  text, text, text, text, text, text, text, text, boolean, text, text, jsonb
) from public, anon, authenticated;
grant execute on function public.capture_public_lead(
  text, text, text, text, text, text, public.lead_source_type,
  text, text, text, text, text, text, text, text, boolean, text, text, jsonb
) to service_role;

comment on column public.leads.lead_intent is 'Public flow: property_owner, residence_request or general.';
comment on column public.leads.lead_context is 'Structured non-sensitive request data for manager follow-up.';
