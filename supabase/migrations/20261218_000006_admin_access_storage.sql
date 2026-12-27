-- Public property photos; writes are performed only by the authenticated server API.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('property-images', 'property-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Existing roles: super_admin = developer, partner = owner, manager = administrator.
-- Remove direct authenticated writes: privileged updates go through role-checked server endpoints.
revoke insert, update, delete on public.properties from authenticated;
revoke insert on public.lead_status_events, public.lead_events from authenticated;
