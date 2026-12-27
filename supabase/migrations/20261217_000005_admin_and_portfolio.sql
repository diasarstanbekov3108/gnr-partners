-- Admin phase: authenticated manager access, editable portfolio and status history.
-- Create the manager first in Supabase Auth, then insert/update their profile with the SQL example below.

grant select, insert, update on public.properties to authenticated;
grant select, insert on public.lead_status_events, public.lead_events to authenticated;

create policy "staff manage own properties" on public.properties
  for all to authenticated
  using (public.current_agency_can_access(agency_id))
  with check (public.current_agency_can_access(agency_id));

create policy "staff create own lead status events" on public.lead_status_events
  for insert to authenticated
  with check (public.current_agency_can_access(agency_id));

-- In Supabase SQL editor, after inviting/creating an Auth user:
-- insert into public.profiles (id, full_name, role, agency_id)
-- values ('AUTH_USER_UUID', 'Manager name', 'manager', (select id from public.agencies where slug = 'gnr-partners'))
-- on conflict (id) do update set role = excluded.role, agency_id = excluded.agency_id, is_active = true;

insert into public.properties (agency_id, internal_code, title, status, city, district, bedrooms, price_amount, description_tr, description_en, description_ru, cover_image_url, is_featured)
select a.id, seed.internal_code, seed.title, 'available'::public.property_status, 'İstanbul', seed.district, seed.bedrooms, seed.price_amount, seed.description_tr, seed.description_en, seed.description_ru, seed.cover_image_url, true
from public.agencies a
cross join (values
  ('GNR-IST-001', 'İstmarina', 'Kartal', '1+1', 58000, 'Deniz manzaralı · 1+1', 'Sea view · 1+1', 'Вид на море · 1+1', 'https://www.emlakkonut.com.tr/images/uploads/1680x981/a4c47e54af7c4cdab1cb5ed3c3d36e93.jpg'),
  ('GNR-IST-002', 'Helis More', 'Kartal', '1+1', 45000, 'Yeni residence · 1+1', 'New residence · 1+1', 'Новый жилой комплекс · 1+1', 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85'),
  ('GNR-IST-003', 'Deluxia Dragos', 'Maltepe', '1+0', 38000, 'Yüksek kat · 1+0', 'High floor · 1+0', 'Высокий этаж · 1+0', 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=900&q=85'),
  ('GNR-IST-004', 'Bahçe Daire', 'Avcılar', '1+1', 26000, 'Bahçe çıkışlı · 1+1', 'Garden access · 1+1', 'Выход в сад · 1+1', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85')
) as seed(internal_code, title, district, bedrooms, price_amount, description_tr, description_en, description_ru, cover_image_url)
where a.slug = 'gnr-partners'
on conflict (agency_id, internal_code) do nothing;
