-- Server-side access only. Public browser roles remain blocked by RLS and
-- explicit revokes in earlier migrations.
grant usage on schema public to service_role;

grant select, insert, update, delete on table
  public.agencies,
  public.profiles,
  public.properties,
  public.leads,
  public.lead_attributions,
  public.lead_status_events,
  public.lead_touch_events,
  public.lead_events,
  public.kvkk_consent_logs
to service_role;

grant usage, select on all sequences in schema public to service_role;
grant execute on function public.capture_public_lead(
  text, text, text, text, text, text, public.lead_source_type,
  text, text, text, text, text, text, text, text, boolean, text
) to service_role;

comment on schema public is 'Public API schema. Browser access is controlled by RLS; privileged server access uses service_role only.';
