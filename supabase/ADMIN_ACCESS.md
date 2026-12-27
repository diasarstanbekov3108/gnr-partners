# Учётные записи панели

Создайте каждого пользователя отдельно в Supabase Authentication. Пароли и ссылки для входа передавайте каждому сотруднику отдельно; не помещайте их в исходный код.

Выполните миграцию `20261218_000006_admin_access_storage.sql`, затем для каждого пользователя выполните SQL ниже, подставив UUID из Authentication и имя. Сначала проверьте, нет ли у пользователя профиля другого агентства: выполнение `ON CONFLICT` меняет его агентство и роль.

```sql
insert into public.profiles (id, full_name, role, agency_id, is_active)
values ('UUID_ПОЛЬЗОВАТЕЛЯ', 'Имя', 'super_admin',
        (select id from public.agencies where slug = 'gnr-partners'), true)
on conflict (id) do update set full_name = excluded.full_name,
  role = excluded.role, agency_id = excluded.agency_id, is_active = true;
```

Роли: `super_admin` — разработчик, `partner` — владелец, `manager` — администратор. Все три роли могут управлять объектами и заявками своей компании. Управление учётными записями через панель пока не реализовано; операции с пользователями выполняются в Supabase. Отключение сотрудника: выставить `is_active = false` в его профиле.
