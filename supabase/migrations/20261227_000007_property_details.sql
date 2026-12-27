-- Optional, public-facing characteristics entered by staff.
alter table public.properties
  add column if not exists property_details jsonb not null default '{}'::jsonb;

alter table public.properties
  add constraint properties_details_object_check check (jsonb_typeof(property_details) = 'object');
