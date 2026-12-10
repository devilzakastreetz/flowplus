-- =====================================================================
--  FlowPulse — Kaizen-система логистического хаба
--  Команда: Сулейман Я., Амир Д., Асанали Б.
--
--  Полный скрипт: таблицы, справочник переходов статусов (регламент),
--  триггеры (номера, история, уведомления, валидация), RLS-политики,
--  Storage-бакет для фото, Realtime и демонстрационные данные.
--
--  Как выполнить: Supabase Dashboard → SQL Editor → New query →
--  вставить весь файл → Run. Повторный запуск пересоздаёт данные
--  в схеме public (демо-пользователи в auth не дублируются).
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- 0. Очистка (для повторного запуска)
-- ---------------------------------------------------------------------
drop trigger if exists on_auth_user_created on auth.users;
drop table if exists public.feedback cascade;
drop table if exists public.notifications cascade;
drop table if exists public.ticket_history cascade;
drop table if exists public.tickets cascade;
drop table if exists public.workflow_transitions cascade;
drop table if exists public.admin_devices cascade;
drop table if exists public.profiles cascade;
drop sequence if exists public.prb_seq;
drop sequence if exists public.kzn_seq;

-- ---------------------------------------------------------------------
-- 1. Таблицы
-- ---------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null,
  email       text,
  role        text not null default 'user' check (role in ('user','staff','admin')),
  position    text,
  department  text,
  created_at  timestamptz not null default now()
);
comment on table public.profiles is 'Пользователи: user — сотрудник склада, staff — персонал (исполнитель), admin — начальник хаба';

create sequence public.prb_seq;
create sequence public.kzn_seq;

create table public.tickets (
  id                uuid primary key default gen_random_uuid(),
  number            text unique,
  type              text not null check (type in ('problem','kaizen')),
  title             text not null check (length(trim(title)) > 0),
  category          text not null,
  description       text not null check (length(trim(description)) > 0),
  location          text,
  solution          text,
  expected_effect   text,
  priority          text not null default 'medium' check (priority in ('low','medium','high','critical')),
  status            text not null default 'Новая' check (status in (
                      'Новая','На рассмотрении','Назначен исполнитель','Принята в работу',
                      'Одобрено','Отклонено','Запланировано','На этапе внедрения',
                      'На проверке','Выполнена','Внедрено','Закрыта','Возвращена на доработку')),
  author_id         uuid not null references public.profiles(id) on delete cascade,
  assignee_id       uuid references public.profiles(id) on delete set null,
  deadline          timestamptz,
  photo_before_url  text,
  photo_after_url   text,
  report_comment    text,
  delay_reason      text,
  feasibility       text,
  resources         text,
  risks             text,
  admin_comment     text,
  rejection_reason  text,
  return_reason     text,
  status_comment    text,
  is_repeat         boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  first_reaction_at timestamptz,
  assigned_at       timestamptz,
  accepted_at       timestamptz,
  completed_at      timestamptz,
  closed_at         timestamptz,
  constraint problem_location_required check (type <> 'problem' or length(trim(coalesce(location,''))) > 0),
  constraint kaizen_fields_required    check (type <> 'kaizen' or (length(trim(coalesce(solution,''))) > 0 and length(trim(coalesce(expected_effect,''))) > 0)),
  constraint rejection_reason_required check (status <> 'Отклонено' or length(trim(coalesce(rejection_reason,''))) > 0)
);
create index tickets_author_idx   on public.tickets(author_id);
create index tickets_assignee_idx on public.tickets(assignee_id);
create index tickets_status_idx   on public.tickets(status);

create table public.ticket_history (
  id          bigint generated always as identity primary key,
  ticket_id   uuid not null references public.tickets(id) on delete cascade,
  actor_id    uuid references public.profiles(id) on delete set null,
  old_status  text,
  new_status  text not null,
  comment     text,
  created_at  timestamptz not null default now()
);
create index ticket_history_ticket_idx on public.ticket_history(ticket_id);

create table public.notifications (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  ticket_id   uuid references public.tickets(id) on delete cascade,
  title       text not null,
  body        text,
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, is_read);

create table public.feedback (
  id          bigint generated always as identity primary key,
  ticket_id   uuid not null references public.tickets(id) on delete cascade,
  author_id   uuid not null references public.profiles(id) on delete cascade,
  rating      int not null check (rating between 1 and 5),
  comment     text,
  created_at  timestamptz not null default now()
);

-- Регламент: разрешённые переходы статусов по ролям
create table public.workflow_transitions (
  type        text not null check (type in ('problem','kaizen')),
  from_status text not null,
  to_status   text not null,
  role        text not null check (role in ('user','staff','admin')),
  primary key (type, from_status, to_status, role)
);

insert into public.workflow_transitions (type, from_status, to_status, role) values
  -- Проблемы: администратор
  ('problem','Новая','На рассмотрении','admin'),
  ('problem','Новая','Назначен исполнитель','admin'),
  ('problem','На рассмотрении','Назначен исполнитель','admin'),
  ('problem','На проверке','Выполнена','admin'),
  ('problem','На проверке','Возвращена на доработку','admin'),
  ('problem','Возвращена на доработку','Назначен исполнитель','admin'),
  ('problem','Выполнена','Закрыта','admin'),
  -- Проблемы: исполнитель
  ('problem','Назначен исполнитель','Принята в работу','staff'),
  ('problem','Принята в работу','На проверке','staff'),
  ('problem','Возвращена на доработку','Принята в работу','staff'),
  ('problem','Возвращена на доработку','На проверке','staff'),
  -- Проблемы: автор
  ('problem','Выполнена','Закрыта','user'),
  ('problem','Выполнена','Возвращена на доработку','user'),
  -- Kaizen: администратор
  ('kaizen','Новая','На рассмотрении','admin'),
  ('kaizen','Новая','Одобрено','admin'),
  ('kaizen','Новая','Отклонено','admin'),
  ('kaizen','На рассмотрении','Одобрено','admin'),
  ('kaizen','На рассмотрении','Отклонено','admin'),
  ('kaizen','Одобрено','Запланировано','admin'),
  ('kaizen','На проверке','Внедрено','admin'),
  ('kaizen','На проверке','Возвращена на доработку','admin'),
  ('kaizen','Возвращена на доработку','Запланировано','admin'),
  ('kaizen','Внедрено','Закрыта','admin'),
  -- Kaizen: исполнитель
  ('kaizen','Одобрено','Запланировано','staff'),
  ('kaizen','Запланировано','На этапе внедрения','staff'),
  ('kaizen','На этапе внедрения','На проверке','staff'),
  ('kaizen','Возвращена на доработку','На этапе внедрения','staff'),
  ('kaizen','Возвращена на доработку','На проверке','staff'),
  -- Kaizen: автор
  ('kaizen','Внедрено','Закрыта','user'),
  ('kaizen','Внедрено','Возвращена на доработку','user');

-- ---------------------------------------------------------------------
-- 2. Вспомогательные функции
-- ---------------------------------------------------------------------
-- Приватная админ-панель: аккаунт администратора привязан к одному устройству.
-- Клиент отправляет заголовок x-device-id; права администратора действуют
-- только с привязанного устройства (компьютер ИЛИ смартфон).
create table if not exists public.admin_devices (
  user_id      uuid primary key references public.profiles(id) on delete cascade,
  device_id    text not null,
  device_label text,
  bound_at     timestamptz not null default now()
);
alter table public.admin_devices enable row level security;  -- политик нет: доступ только через функции ниже

-- Realtime проверяет RLS без HTTP-заголовков (или с не-JSON значением): не падать, а вернуть null
create or replace function public.request_headers() returns json
language plpgsql stable set search_path = public as $$
declare raw text := current_setting('request.headers', true);
begin
  if raw is null or btrim(raw) = '' then return null; end if;
  return raw::json;
exception when others then
  return null;
end $$;

create or replace function public.request_device() returns text
language sql stable set search_path = public as $$
  select nullif(public.request_headers()->>'x-device-id', '');
$$;

create or replace function public.admin_device_ok() returns boolean
language sql stable security definer set search_path = public as $$
  select case
    -- нет HTTP-заголовков (Realtime, SQL-консоль) — проверку выполняет следующий REST-запрос
    when public.request_headers() is null then true
    else exists (select 1 from public.admin_devices d
                 where d.user_id = auth.uid() and d.device_id = public.request_device())
  end;
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
         and public.admin_device_ok();
$$;

-- Привязка: первое устройство, с которого вошёл админ, становится единственным.
-- Ответ: bound (привязано сейчас) | ok (это и есть привязанное) | denied | not_admin
create or replace function public.claim_admin_device(p_device text, p_label text default null)
returns text language plpgsql security definer set search_path = public as $$
declare cur text;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') then
    return 'not_admin';
  end if;
  if coalesce(p_device, '') = '' or p_device is distinct from public.request_device() then
    return 'denied';
  end if;
  select device_id into cur from public.admin_devices where user_id = auth.uid();
  if cur is null then
    insert into public.admin_devices (user_id, device_id, device_label) values (auth.uid(), p_device, p_label);
    return 'bound';
  elsif cur = p_device then
    update public.admin_devices set device_label = coalesce(p_label, device_label) where user_id = auth.uid();
    return 'ok';
  end if;
  return 'denied';
end $$;

-- Отвязка возможна только с привязанного устройства
create or replace function public.release_admin_device(p_device text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from public.admin_devices
  where user_id = auth.uid() and device_id = p_device and p_device = public.request_device();
  return found;
end $$;

create or replace function public.admin_device_info() returns table(device_label text, bound_at timestamptz)
language sql stable security definer set search_path = public as $$
  select device_label, bound_at from public.admin_devices where user_id = auth.uid();
$$;

create or replace function public.is_seeding() returns boolean
language sql stable as $$
  select coalesce(current_setting('kaizen.seeding', true), '') = 'on';
$$;

-- Новый пользователь Auth → профиль (роль по умолчанию — user; роль меняет только админ)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, role, position)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'full_name',''), split_part(new.email,'@',1)),
    new.email,
    'user',
    nullif(new.raw_user_meta_data->>'position','')
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Защита роли от самостоятельного изменения
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end $$;

create trigger profiles_guard before update on public.profiles
  for each row execute function public.profiles_guard();

-- Рассылка уведомления
create or replace function public.notify(p_user uuid, p_ticket uuid, p_title text, p_body text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, ticket_id, title, body)
  select p_user, p_ticket, p_title, p_body where p_user is not null;
$$;

-- ---------------------------------------------------------------------
-- 3. Триггеры заявок
-- ---------------------------------------------------------------------
-- 3.1 Перед вставкой: номер, статус «Новая», автор, признак повторного обращения
create or replace function public.tickets_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.number is null then
    if new.type = 'problem' then
      new.number := 'PRB-' || lpad(nextval('public.prb_seq')::text, 3, '0');
    else
      new.number := 'KZN-' || lpad(nextval('public.kzn_seq')::text, 3, '0');
    end if;
  end if;

  if public.is_seeding() then return new; end if;

  new.status      := 'Новая';
  new.assignee_id := null;
  new.deadline    := null;
  new.created_at  := now();
  new.updated_at  := now();
  if auth.uid() is not null then new.author_id := auth.uid(); end if;

  if new.type = 'problem' and coalesce(new.photo_before_url,'') = '' then
    raise exception 'Для заявки о проблеме обязательно фото';
  end if;

  -- Повторное обращение: та же категория и то же место за последние 90 дней
  if new.type = 'problem' and exists (
    select 1 from public.tickets t
    where t.type = 'problem'
      and t.category = new.category
      and lower(trim(t.location)) = lower(trim(new.location))
      and t.created_at > now() - interval '90 days'
  ) then
    new.is_repeat := true;
  end if;
  return new;
end $$;

create trigger tickets_before_insert before insert on public.tickets
  for each row execute function public.tickets_before_insert();

-- 3.2 После вставки: история + уведомление администраторам
create or replace function public.tickets_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare a record;
begin
  if public.is_seeding() then return new; end if;
  insert into public.ticket_history (ticket_id, actor_id, old_status, new_status, comment)
  values (new.id, new.author_id, null, new.status,
          case when new.type = 'problem' then 'Заявка о проблеме создана' else 'Kaizen-идея подана' end);
  for a in select id from public.profiles where role = 'admin' and id <> new.author_id loop
    perform public.notify(a.id, new.id, '#' || new.number || ' · Новая', new.title);
  end loop;
  return new;
end $$;

create trigger tickets_after_insert after insert on public.tickets
  for each row execute function public.tickets_after_insert();

-- 3.3 Перед обновлением: регламент переходов, защита полей, отметки времени
create or replace function public.tickets_before_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r   text;
begin
  new.updated_at := now();
  if public.is_seeding() then return new; end if;

  -- неизменяемые поля
  new.number     := old.number;
  new.type       := old.type;
  new.author_id  := old.author_id;
  new.created_at := old.created_at;

  if uid is not null then
    select role into r from public.profiles where id = uid;
    -- админ с непривязанного устройства действует как обычный пользователь
    if r = 'admin' and not public.admin_device_ok() then r := 'user'; end if;

    -- защита полей по ролям
    if r <> 'admin' then
      new.title := old.title; new.category := old.category; new.description := old.description;
      new.location := old.location; new.priority := old.priority;
      new.assignee_id := old.assignee_id; new.deadline := old.deadline;
      new.feasibility := old.feasibility; new.resources := old.resources; new.risks := old.risks;
      new.admin_comment := old.admin_comment; new.rejection_reason := old.rejection_reason;
      new.is_repeat := old.is_repeat; new.photo_before_url := old.photo_before_url;
    end if;
    if r = 'user' then
      new.report_comment := old.report_comment; new.photo_after_url := old.photo_after_url;
      new.delay_reason := old.delay_reason;
    end if;

    -- проверка перехода по регламенту
    if new.status is distinct from old.status then
      if not exists (
        select 1 from public.workflow_transitions w
        where w.type = old.type and w.from_status = old.status and w.to_status = new.status and w.role = r
      ) or (r = 'staff' and old.assignee_id is distinct from uid)
        or (r = 'user'  and old.author_id  is distinct from uid) then
        raise exception 'Недопустимый переход статуса «%» → «%» для роли %', old.status, new.status, r;
      end if;
    end if;
  end if;

  if new.status is distinct from old.status then
    if new.status = 'Возвращена на доработку' and coalesce(trim(new.return_reason),'') = '' then
      raise exception 'Укажите причину возврата на доработку';
    end if;
    if new.status in ('Назначен исполнитель','Одобрено') and new.assignee_id is null then
      raise exception 'Назначьте исполнителя';
    end if;
    if old.status = 'Новая' and new.first_reaction_at is null then new.first_reaction_at := now(); end if;
    if new.status in ('Назначен исполнитель','Одобрено') then new.assigned_at := now(); end if;
    if new.status in ('Принята в работу','На этапе внедрения') and new.accepted_at is null then new.accepted_at := now(); end if;
    if new.status in ('Выполнена','Внедрено') then new.completed_at := now(); end if;
    if new.status = 'Возвращена на доработку' then new.completed_at := null; end if;
    if new.status in ('Закрыта','Отклонено') then new.closed_at := now(); end if;
  end if;
  return new;
end $$;

create trigger tickets_before_update before update on public.tickets
  for each row execute function public.tickets_before_update();

-- 3.4 После обновления: история и уведомления участникам
create or replace function public.tickets_after_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  actor uuid := auth.uid();
  t     text;
  b     text;
  a     record;
begin
  if public.is_seeding() then return new; end if;

  -- смена исполнителя без смены статуса
  if new.assignee_id is distinct from old.assignee_id and new.status = old.status and new.assignee_id is not null then
    perform public.notify(new.assignee_id, new.id, 'Новая задача #' || new.number, new.title);
  end if;

  if new.status is not distinct from old.status then return new; end if;

  insert into public.ticket_history (ticket_id, actor_id, old_status, new_status, comment)
  values (new.id, actor, old.status, new.status, nullif(trim(coalesce(new.status_comment,'')),''));

  t := '#' || new.number || ' · ' || new.status;
  b := new.title || coalesce(' — ' || nullif(trim(new.status_comment),''), '');

  if new.author_id is distinct from actor then
    perform public.notify(new.author_id, new.id, t, b);
  end if;
  if new.assignee_id is not null and new.assignee_id is distinct from actor and new.assignee_id <> new.author_id then
    perform public.notify(new.assignee_id, new.id,
      case when new.status in ('Назначен исполнитель','Одобрено') then 'Новая задача #' || new.number else t end, b);
  end if;
  if new.status in ('На проверке','Возвращена на доработку','Закрыта') then
    for a in select id from public.profiles
             where role = 'admin' and id is distinct from actor and id <> new.author_id loop
      perform public.notify(a.id, new.id, t, b);
    end loop;
  end if;
  return new;
end $$;

create trigger tickets_after_update after update on public.tickets
  for each row execute function public.tickets_after_update();

-- Служебные функции нельзя вызывать напрямую через API (/rest/v1/rpc)
alter function public.is_seeding() set search_path = public;
revoke execute on function public.notify(uuid, uuid, text, text) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.profiles_guard() from public, anon, authenticated;
revoke execute on function public.tickets_before_insert() from public, anon, authenticated;
revoke execute on function public.tickets_after_insert() from public, anon, authenticated;
revoke execute on function public.tickets_before_update() from public, anon, authenticated;
revoke execute on function public.tickets_after_update() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke execute on function public.request_headers() from public, anon;
revoke execute on function public.request_device() from public, anon;
revoke execute on function public.admin_device_ok() from public, anon;
revoke execute on function public.claim_admin_device(text, text) from public, anon;
revoke execute on function public.release_admin_device(text) from public, anon;
revoke execute on function public.admin_device_info() from public, anon;
grant execute on function public.request_headers(), public.request_device(), public.admin_device_ok(),public.claim_admin_device(text, text),
  public.release_admin_device(text), public.admin_device_info() to authenticated;

-- ---------------------------------------------------------------------
-- 4. RLS-политики
-- ---------------------------------------------------------------------
alter table public.profiles             enable row level security;
alter table public.tickets              enable row level security;
alter table public.ticket_history       enable row level security;
alter table public.notifications        enable row level security;
alter table public.feedback             enable row level security;
alter table public.workflow_transitions enable row level security;

-- profiles
create policy profiles_select on public.profiles for select to authenticated using (true);
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- tickets: админ видит всё, автор — свои, исполнитель — назначенные
create policy tickets_select on public.tickets for select to authenticated
  using (public.is_admin() or author_id = auth.uid() or assignee_id = auth.uid());
create policy tickets_insert on public.tickets for insert to authenticated
  with check (author_id = auth.uid());
create policy tickets_update on public.tickets for update to authenticated
  using (public.is_admin() or author_id = auth.uid() or assignee_id = auth.uid());
create policy tickets_delete on public.tickets for delete to authenticated
  using (public.is_admin());

-- ticket_history: видна тем, кто видит заявку (запись — только триггерами)
create policy history_select on public.ticket_history for select to authenticated
  using (exists (select 1 from public.tickets t where t.id = ticket_id));

-- notifications: только свои
create policy notifications_select on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated using (user_id = auth.uid());
create policy notifications_delete on public.notifications for delete to authenticated using (user_id = auth.uid());

-- feedback: оценку ставит автор выполненной заявки
create policy feedback_select on public.feedback for select to authenticated
  using (public.is_admin() or author_id = auth.uid()
         or exists (select 1 from public.tickets t where t.id = ticket_id and t.assignee_id = auth.uid()));
create policy feedback_insert on public.feedback for insert to authenticated
  with check (author_id = auth.uid() and exists (
    select 1 from public.tickets t
    where t.id = ticket_id and t.author_id = auth.uid() and t.status in ('Выполнена','Внедрено')));

create policy transitions_select on public.workflow_transitions for select to authenticated using (true);

-- ---------------------------------------------------------------------
-- 5. Storage: бакет для фото «до» и «после»
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 10485760, array['image/jpeg','image/png','image/webp','image/heic','image/gif'])
on conflict (id) do update set public = true;

drop policy if exists "flowpulse_photos_read"   on storage.objects;
drop policy if exists "flowpulse_photos_insert" on storage.objects;
drop policy if exists "flowpulse_photos_delete" on storage.objects;
create policy "flowpulse_photos_read"   on storage.objects for select using (bucket_id = 'photos');
create policy "flowpulse_photos_insert" on storage.objects for insert to authenticated with check (bucket_id = 'photos');
create policy "flowpulse_photos_delete" on storage.objects for delete to authenticated using (bucket_id = 'photos' and owner = auth.uid());

-- ---------------------------------------------------------------------
-- 6. Realtime
-- ---------------------------------------------------------------------
alter table public.tickets        replica identity full;
alter table public.notifications  replica identity full;
do $$
declare tbl text;
begin
  foreach tbl in array array['tickets','ticket_history','notifications','feedback','profiles'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- =====================================================================
-- 7. ДЕМОНСТРАЦИОННЫЕ ДАННЫЕ
--    Команда: Сулейман Я. (администратор), Амир Д. (персонал),
--    Асанали Б. (пользователь). Логины — 4 цифры (0001, 2001, 1001).
--    Пароли в репозиторий не попадают: замените 'change-me-…' перед запуском
--    (или задайте пароли в Supabase → Authentication → Users).
-- =====================================================================
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                        confirmation_token, email_change, email_change_token_new, recovery_token)
select '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
       extensions.crypt(u.pw, extensions.gen_salt('bf')), now(),
       '{"provider":"email","providers":["email"]}'::jsonb,
       jsonb_build_object('full_name', u.full_name), now(), now(), '', '', '', ''
from (values
  ('00000000-0000-4000-a000-000000000001'::uuid, '0001@flowpulse.kz', 'Сулейман Я.', 'change-me-1'),
  ('00000000-0000-4000-a000-000000000004'::uuid, '2001@flowpulse.kz', 'Амир Д.',     'change-me-2'),
  ('00000000-0000-4000-a000-000000000002'::uuid, '1001@flowpulse.kz', 'Асанали Б.',  'change-me-3')
) as u(id, email, full_name, pw)
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users u
where u.id::text like '00000000-0000-4000-a000-00000000000%'
  and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email');

insert into public.profiles (id, full_name, email, role, position, department) values
  ('00000000-0000-4000-a000-000000000001', 'Сулейман Я.', '0001@flowpulse.kz', 'admin', 'Начальник хаба',          'Управление хабом'),
  ('00000000-0000-4000-a000-000000000004', 'Амир Д.',     '2001@flowpulse.kz', 'staff', 'Инженер склада',          'Техническая служба'),
  ('00000000-0000-4000-a000-000000000002', 'Асанали Б.',  '1001@flowpulse.kz', 'user',  'Кладовщик, зона приёмки', 'Склад')
on conflict (id) do update set full_name = excluded.full_name, email = excluded.email, role = excluded.role,
  position = excluded.position, department = excluded.department;

-- Демо-заявки вставляются без триггеров (история задаётся явно)
set kaizen.seeding = 'on';

with ids as (
  select '00000000-0000-4000-a000-000000000001'::uuid as adm,
         '00000000-0000-4000-a000-000000000002'::uuid as usr,
         '00000000-0000-4000-a000-000000000004'::uuid as eng
)
insert into public.tickets (number, type, title, category, description, location, solution, expected_effect, priority, status,
  author_id, assignee_id, deadline, photo_before_url, photo_after_url, report_comment, delay_reason,
  feasibility, resources, risks, admin_comment, rejection_reason, return_reason, is_repeat,
  created_at, first_reaction_at, assigned_at, accepted_at, completed_at, closed_at)
select v.* from ids, lateral (values
  -- ПРОБЛЕМЫ ----------------------------------------------------------
  ('PRB-001','problem','Сбой сканера штрих-кодов в зоне приёмки','WMS и IT-системы',
   'ТСД на линии приёмки №2 не считывает штрих-коды EAN-13 с паллетных этикеток. Приёмка идёт вручную, у ворот очередь из 3 фур.',
   'Зона приёмки, ворота №1', 'Проверить прошивку и заменить сканирующий модуль', null, 'high', 'Новая',
   ids.usr, null::uuid, null::timestamptz, '/demo/scanner-before.svg', null, null, null,
   null, null, null, null, null, null, false,
   now() - interval '40 minutes', null::timestamptz, null::timestamptz, null::timestamptz, null::timestamptz, null::timestamptz),

  ('PRB-002','problem','Неисправен гидравлический доклевеллер на рампе №3','Зона погрузки-разгрузки',
   'Платформа доклевеллера не поднимается до уровня кузова, гидравлика гудит. Отгрузка на рампе №3 остановлена, машины переводим на рампу №2.',
   'Рампа №3', null, null, 'critical', 'Принята в работу',
   ids.usr, ids.eng, now() + interval '5 hours', '/demo/dock-before.svg', null, null, null,
   null, null, null, null, null, null, false,
   now() - interval '7 hours', now() - interval '6 hours 40 minutes', now() - interval '6 hours 30 minutes', now() - interval '5 hours', null, null),

  ('PRB-003','problem','Течь гидравлики у ричтрака в секторе B','Складское оборудование',
   'Под ричтраком №7 масляное пятно, на полу скользко. Техника выведена из работы, сектор B обслуживается одним погрузчиком.',
   'Сектор B, стеллаж 12', null, null, 'high', 'На проверке',
   ids.usr, ids.eng, now() + interval '1 day', '/demo/forklift-before.svg', '/demo/forklift-after.svg',
   'Заменён шланг высокого давления, долито масло HLP-46, пятно убрано сорбентом. Тестовый подъём 1200 кг — течи нет.', null,
   null, null, null, null, null, null, false,
   now() - interval '2 days', now() - interval '47 hours', now() - interval '46 hours', now() - interval '30 hours', null, null),

  ('PRB-004','problem','Не работает освещение в зоне кросс-докинга','Безопасность',
   'Не горят 6 светильников над проездом погрузчиков, ночная смена работает в полутьме.',
   'Зона кросс-докинга', null, null, 'high', 'Выполнена',
   ids.usr, ids.eng, now() - interval '1 day', '/demo/light-before.svg', '/demo/light-after.svg',
   'Заменены 6 светильников LED 150 Вт, проверена линия питания и автомат щита ЩО-3.', null,
   null, null, null, null, null, null, false,
   now() - interval '3 days', now() - interval '70 hours', now() - interval '69 hours', now() - interval '60 hours', now() - interval '30 hours', null),

  ('PRB-005','problem','Зависает печать транспортных накладных в WMS','WMS и IT-системы',
   'При печати пакета ТТН больше 20 штук модуль печати WMS зависает на 5–7 минут. Водители ждут документы.',
   'Зона отгрузки, пост логиста', null, null, 'high', 'Назначен исполнитель',
   ids.usr, ids.eng, now() + interval '20 hours', '/demo/generic-before.svg', null, null, null,
   null, null, null, null, null, null, false,
   now() - interval '5 hours', now() - interval '4 hours', now() - interval '4 hours', null, null, null),

  ('PRB-006','problem','Повреждено ограждение стеллажа в секторе C','Безопасность',
   'Погрузчик задел защитный отбойник, стойка стеллажа деформирована. Ряд закрыт лентой.',
   'Сектор C, ряд 4', null, null, 'critical', 'Закрыта',
   ids.usr, ids.eng, now() - interval '9 days', '/demo/rack-before.svg', '/demo/rack-after.svg',
   'Стойка заменена, установлен новый отбойник, проведена проверка нагрузки.', null,
   null, null, null, null, null, null, false,
   now() - interval '10 days', now() - interval '239 hours', now() - interval '238 hours', now() - interval '236 hours', now() - interval '220 hours', now() - interval '216 hours'),

  ('PRB-007','problem','Неоптимальный маршрут доставки в Наурызбайский район','Транспорт и маршруты',
   'Машины маршрута №14 возвращаются через центр города: лишние 20+ км и опоздания в окна доставки.',
   'Маршрут №14', null, null, 'medium', 'Закрыта',
   ids.usr, ids.eng, now() - interval '14 days', '/demo/route-before.svg', '/demo/route-after.svg',
   'Маршрут перестроен через ВОАД, добавлена точка дозаправки.', null,
   null, null, null, null, null, null, false,
   now() - interval '20 days', now() - interval '19 days', now() - interval '19 days', now() - interval '18 days', now() - interval '15 days', now() - interval '14 days'),

  -- KAIZEN-ИДЕИ -------------------------------------------------------
  ('KZN-001','kaizen','Цветовая разметка и QR-навигация в зоне комплектации','Организация процессов',
   'Комплектовщики тратят до 25% смены на поиск ячеек: адресация на стеллажах выцвела, новые сотрудники путают ряды.',
   'Зона комплектации, сектора A–C',
   'Нанести цветовую напольную разметку по зонам (A — синий, B — зелёный, C — жёлтый) и QR-коды на торцах стеллажей с переходом к карте ячеек в WMS.',
   'Комплектация быстрее на 18%, ошибок отбора меньше на 30%, адаптация новичков за 4 смены вместо 10.',
   'medium', 'На рассмотрении',
   ids.usr, null::uuid, null::timestamptz, null, null, null, null,
   null, null, null, null, null, null, false,
   now() - interval '1 day', now() - interval '20 hours', null, null, null, null),

  ('KZN-002','kaizen','Перенос зоны упаковки ближе к рампам отгрузки','Организация процессов',
   'Упакованные паллеты везут через весь склад: 2,1 км лишнего пробега погрузчика за смену.',
   'Зона упаковки → Рампа №2',
   'Перенести 3 стола упаковки к рампе №2, освободившееся место отдать под буфер приёмки.',
   'Минус 12 минут на отгрузку одной машины, пробег погрузчиков меньше на 2,1 км в смену.',
   'medium', 'На этапе внедрения',
   ids.usr, ids.eng, now() + interval '4 days', null, null, null, null,
   'Целесообразно: перенос за одну ночную смену', 'Бригада из 3 человек, 1 смена', 'Временная теснота у рампы №2', 'Одобрено, план на эту неделю', null, null, false,
   now() - interval '6 days', now() - interval '5 days', now() - interval '5 days', now() - interval '3 days', null, null),

  ('KZN-003','kaizen','Электронный чек-лист приёмки ТС на планшете','WMS и IT-системы',
   'Бумажные акты приёмки теряются, фото пломб не сохраняются, спорные случаи с перевозчиками решаются неделями.',
   'Зона приёмки',
   'Чек-лист в планшете с обязательной фотофиксацией пломб и выгрузкой в WMS.',
   'Отказ от бумажных актов, минус 7 минут на приёмку одной машины, доказательная база по претензиям.',
   'medium', 'Закрыта',
   ids.usr, ids.eng, now() - interval '12 days', null, null, 'Чек-лист запущен на 4 планшетах, обучены 12 кладовщиков.', null,
   'Высокая', '4 планшета, 2 дня настройки', 'Нет', 'Внедрено, отличный результат', null, null, false,
   now() - interval '25 days', now() - interval '24 days', now() - interval '24 days', now() - interval '22 days', now() - interval '13 days', now() - interval '12 days'),

  ('KZN-004','kaizen','Закупка роботов-тележек AMR для перемещения паллет','Складское оборудование',
   'Не хватает водителей погрузчиков в ночную смену.',
   'Весь склад',
   'Купить 6 автономных мобильных роботов для внутренних перемещений.',
   'Снижение потребности в водителях погрузчиков на 3 ставки.',
   'low', 'Отклонено',
   ids.usr, null::uuid, null::timestamptz, null, null, null, null,
   null, null, null, null, 'Бюджет на этот год исчерпан; вернёмся к идее при планировании следующего года', null, false,
   now() - interval '18 days', now() - interval '17 days', null, null, null, now() - interval '17 days')
) as v(number, type, title, category, description, location, solution, expected_effect, priority, status,
       author_id, assignee_id, deadline, photo_before_url, photo_after_url, report_comment, delay_reason,
       feasibility, resources, risks, admin_comment, rejection_reason, return_reason, is_repeat,
       created_at, first_reaction_at, assigned_at, accepted_at, completed_at, closed_at);

alter table public.tickets disable trigger user;
update public.tickets set updated_at = coalesce(closed_at, completed_at, accepted_at, assigned_at, first_reaction_at, created_at);
alter table public.tickets enable trigger user;

-- История статусов (аудит-лог) для демо-заявок
create or replace function pg_temp.h(num text, actor uuid, o text, n text, cmt text, at timestamptz) returns void
language sql as $$
  insert into public.ticket_history (ticket_id, actor_id, old_status, new_status, comment, created_at)
  select id, actor, o, n, cmt, at from public.tickets where number = num;
$$;

do $$
declare
  adm uuid := '00000000-0000-4000-a000-000000000001';
  usr uuid := '00000000-0000-4000-a000-000000000002';
  eng uuid := '00000000-0000-4000-a000-000000000004';
begin
  perform pg_temp.h('PRB-001', usr, null, 'Новая', 'Заявка о проблеме создана', now() - interval '40 minutes');

  perform pg_temp.h('PRB-002', usr, null, 'Новая', 'Заявка о проблеме создана', now() - interval '7 hours');
  perform pg_temp.h('PRB-002', adm, 'Новая', 'На рассмотрении', 'Критично: отгрузка остановлена', now() - interval '6 hours 40 minutes');
  perform pg_temp.h('PRB-002', adm, 'На рассмотрении', 'Назначен исполнитель', 'Исполнитель: Амир Д.', now() - interval '6 hours 30 minutes');
  perform pg_temp.h('PRB-002', eng, 'Назначен исполнитель', 'Принята в работу', 'Диагностика: износ уплотнений цилиндра', now() - interval '5 hours');

  perform pg_temp.h('PRB-003', usr, null, 'Новая', 'Заявка о проблеме создана', now() - interval '2 days');
  perform pg_temp.h('PRB-003', adm, 'Новая', 'Назначен исполнитель', 'Исполнитель: Амир Д.', now() - interval '46 hours');
  perform pg_temp.h('PRB-003', eng, 'Назначен исполнитель', 'Принята в работу', null, now() - interval '30 hours');
  perform pg_temp.h('PRB-003', eng, 'Принята в работу', 'На проверке', 'Заменён шланг, течи нет', now() - interval '3 hours');

  perform pg_temp.h('PRB-004', usr, null, 'Новая', 'Заявка о проблеме создана', now() - interval '3 days');
  perform pg_temp.h('PRB-004', adm, 'Новая', 'Назначен исполнитель', 'Исполнитель: Амир Д.', now() - interval '69 hours');
  perform pg_temp.h('PRB-004', eng, 'Назначен исполнитель', 'Принята в работу', null, now() - interval '60 hours');
  perform pg_temp.h('PRB-004', eng, 'Принята в работу', 'На проверке', 'Заменены 6 светильников', now() - interval '34 hours');
  perform pg_temp.h('PRB-004', adm, 'На проверке', 'Выполнена', 'Отчёт принят', now() - interval '30 hours');

  perform pg_temp.h('PRB-005', usr, null, 'Новая', 'Заявка о проблеме создана', now() - interval '5 hours');
  perform pg_temp.h('PRB-005', adm, 'Новая', 'Назначен исполнитель', 'Исполнитель: Амир Д.', now() - interval '4 hours');

  perform pg_temp.h('PRB-006', usr, null, 'Новая', 'Заявка о проблеме создана', now() - interval '10 days');
  perform pg_temp.h('PRB-006', adm, 'Новая', 'Назначен исполнитель', 'Исполнитель: Амир Д.', now() - interval '238 hours');
  perform pg_temp.h('PRB-006', eng, 'Назначен исполнитель', 'Принята в работу', null, now() - interval '236 hours');
  perform pg_temp.h('PRB-006', eng, 'Принята в работу', 'На проверке', 'Стойка заменена', now() - interval '222 hours');
  perform pg_temp.h('PRB-006', adm, 'На проверке', 'Выполнена', 'Отчёт принят', now() - interval '220 hours');
  perform pg_temp.h('PRB-006', usr, 'Выполнена', 'Закрыта', 'Оценка: 5', now() - interval '216 hours');

  perform pg_temp.h('PRB-007', usr, null, 'Новая', 'Заявка о проблеме создана', now() - interval '20 days');
  perform pg_temp.h('PRB-007', adm, 'Новая', 'Назначен исполнитель', 'Исполнитель: Амир Д.', now() - interval '19 days');
  perform pg_temp.h('PRB-007', eng, 'Назначен исполнитель', 'Принята в работу', null, now() - interval '18 days');
  perform pg_temp.h('PRB-007', eng, 'Принята в работу', 'На проверке', 'Маршрут перестроен через ВОАД', now() - interval '16 days');
  perform pg_temp.h('PRB-007', adm, 'На проверке', 'Выполнена', 'Отчёт принят', now() - interval '15 days');
  perform pg_temp.h('PRB-007', usr, 'Выполнена', 'Закрыта', 'Оценка: 4', now() - interval '14 days');

  perform pg_temp.h('KZN-001', usr, null, 'Новая', 'Kaizen-идея подана', now() - interval '1 day');
  perform pg_temp.h('KZN-001', adm, 'Новая', 'На рассмотрении', 'Оцениваем стоимость разметки', now() - interval '20 hours');

  perform pg_temp.h('KZN-002', usr, null, 'Новая', 'Kaizen-идея подана', now() - interval '6 days');
  perform pg_temp.h('KZN-002', adm, 'Новая', 'Одобрено', 'Одобрено, план на эту неделю', now() - interval '5 days');
  perform pg_temp.h('KZN-002', adm, 'Одобрено', 'Запланировано', 'Исполнитель: Амир Д.', now() - interval '5 days');
  perform pg_temp.h('KZN-002', eng, 'Запланировано', 'На этапе внедрения', 'Столы переносим ночью', now() - interval '3 days');

  perform pg_temp.h('KZN-003', usr, null, 'Новая', 'Kaizen-идея подана', now() - interval '25 days');
  perform pg_temp.h('KZN-003', adm, 'Новая', 'Одобрено', null, now() - interval '24 days');
  perform pg_temp.h('KZN-003', adm, 'Одобрено', 'Запланировано', 'Исполнитель: Амир Д.', now() - interval '24 days');
  perform pg_temp.h('KZN-003', eng, 'Запланировано', 'На этапе внедрения', null, now() - interval '22 days');
  perform pg_temp.h('KZN-003', eng, 'На этапе внедрения', 'На проверке', 'Чек-лист на 4 планшетах', now() - interval '14 days');
  perform pg_temp.h('KZN-003', adm, 'На проверке', 'Внедрено', 'Отличный результат', now() - interval '13 days');
  perform pg_temp.h('KZN-003', usr, 'Внедрено', 'Закрыта', 'Оценка: 5', now() - interval '12 days');

  perform pg_temp.h('KZN-004', usr, null, 'Новая', 'Kaizen-идея подана', now() - interval '18 days');
  perform pg_temp.h('KZN-004', adm, 'Новая', 'Отклонено', 'Бюджет на этот год исчерпан', now() - interval '17 days');

  -- Обратная связь
  insert into public.feedback (ticket_id, author_id, rating, comment, created_at)
  select id, usr, 5, 'Быстро и аккуратно, погрузчики снова ездят без объезда.', now() - interval '216 hours' from public.tickets where number = 'PRB-006';
  insert into public.feedback (ticket_id, author_id, rating, comment, created_at)
  select id, usr, 4, 'Маршрут стал короче на 14 км, но окна доставки всё ещё узкие.', now() - interval '14 days' from public.tickets where number = 'PRB-007';
  insert into public.feedback (ticket_id, author_id, rating, comment, created_at)
  select id, usr, 5, 'Приёмка стала заметно быстрее, спорных актов больше нет.', now() - interval '12 days' from public.tickets where number = 'KZN-003';

  -- Уведомления
  insert into public.notifications (user_id, ticket_id, title, body, is_read, created_at)
  select x.u, t.id, x.title, t.title, x.r, x.at
  from (values
    (usr, 'PRB-004', '#PRB-004 · Выполнена', false, now() - interval '30 hours'),
    (usr, 'PRB-002', '#PRB-002 · Принята в работу', false, now() - interval '5 hours'),
    (usr, 'KZN-002', '#KZN-002 · На этапе внедрения', true, now() - interval '3 days'),
    (usr, 'KZN-004', '#KZN-004 · Отклонено', true, now() - interval '17 days'),
    (eng, 'PRB-005', 'Новая задача #PRB-005', false, now() - interval '4 hours'),
    (eng, 'PRB-002', 'Новая задача #PRB-002', true, now() - interval '6 hours 30 minutes'),
    (adm, 'PRB-001', '#PRB-001 · Новая', false, now() - interval '40 minutes'),
    (adm, 'PRB-003', '#PRB-003 · На проверке', false, now() - interval '3 hours'),
    (adm, 'KZN-001', '#KZN-001 · Новая', true, now() - interval '1 day')
  ) as x(u, num, title, r, at)
  join public.tickets t on t.number = x.num;
end $$;

reset kaizen.seeding;

select setval('public.prb_seq', 7);
select setval('public.kzn_seq', 4);

-- Готово. Аккаунты команды (логин — 4 цифры):
--   0001 — Сулейман Я., Администратор (вход только в приложении для ПК)
--   2001 — Амир Д., Персонал
--   1001 — Асанали Б., Пользователь
-- Пароли задаются отдельно (в файле — заглушки change-me-…).
-- Админ-панель привязывается к первому компьютеру, с которого войдёт администратор.
-- Сброс привязки: delete from public.admin_devices;
