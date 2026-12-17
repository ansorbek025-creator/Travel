-- =====================================================================
--  SafarGo — HAMMASI BIR YO'LA (yagona to'liq fayl)
--
--  Qanday ishlatiladi:
--    Supabase → SQL Editor → New query → FAQAT shu faylni to'liq joylashtiring → Run
--
--  • Bo'sh bazada ham, avvalgi fayllar ishga tushirilgan bazada ham ishlaydi.
--  • Qayta-qayta ishga tushirsa ham bo'ladi: hech narsa ikki marta qo'shilmaydi,
--    mavjud bronlar, to'lovlar (daromad), mijozlar va saytlar o'chmaydi.
--  • Ichida: jadvallar, xavfsizlik, funksiyalar, super admin,
--    SafarGo sayti, 28 ta yo'nalish, sovg'alar va bildirishnomalar.
--  • Boshqa (01–05) fayllarni endi ishga tushirish shart emas.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;


-- =====================================================================
-- 1. JADVALLAR
-- =====================================================================

-- Agentliklar (har biri — alohida sayt: index.html?a=slug)
create table if not exists public.agencies (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]{3,30}$'),
  name        text not null check (length(name) between 2 and 40),
  owner_name  text not null default '',
  owner_email text,
  owner_id    uuid references auth.users on delete set null,
  active      boolean not null default true,
  tagline     text not null default 'Sayohatingiz shu yerdan boshlanadi',
  hero_text   text not null default 'Shunchaki yo''nalish emas — butun umr esda qoladigan sayohat',
  hero_img    text not null default 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=1800&q=70&auto=format&fit=crop',
  note        text not null default '',
  accent      text not null default '#e2582c' check (accent ~ '^#[0-9a-fA-F]{6}$'),
  phone       text not null default '',
  telegram    text not null default '',
  address     text not null default '',
  usd_rate    int  not null default 12850 check (usd_rate > 0),
  airlines    text[] not null default '{}',
  faq         jsonb not null default '[]',
  created_at  timestamptz not null default now()
);
alter table public.agencies add column if not exists owner_name text not null default '';

create table if not exists public.super_admins (
  user_id    uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

-- Yo'nalishlar
create table if not exists public.destinations (
  id          text primary key default substr(md5(random()::text || clock_timestamp()::text), 1, 12),
  agency_id   uuid references public.agencies on delete cascade,
  name        text not null,
  country     text not null,
  code        text,
  rating      numeric(2,1) not null default 4.5,
  price       int  not null check (price > 0),
  off         int  not null default 0 check (off between 0 and 90),
  tags        text[] not null default '{}',
  flight      text,
  img         text,
  description text,
  sort        int  not null default 0
);

-- Profil (ism, telefon, valyuta)
create table if not exists public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  name       text not null default '',
  phone      text not null default '',
  currency   text not null default 'USD' check (currency in ('USD', 'UZS')),
  notify     boolean not null default true,
  created_at timestamptz not null default now()
);

-- Mijozning shu saytdagi hisobi (ballar har saytda alohida)
create table if not exists public.customers (
  agency_id     uuid not null references public.agencies on delete cascade,
  user_id       uuid not null references auth.users on delete cascade,
  points        int  not null default 0 check (points >= 0),
  subscribed    boolean not null default false,
  notes_seen_at timestamptz not null default 'epoch',
  msgs_seen_at  timestamptz not null default 'epoch',
  created_at    timestamptz not null default now(),
  primary key (agency_id, user_id)
);

create table if not exists public.bookings (
  id         bigint generated always as identity primary key,
  agency_id  uuid references public.agencies on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  dest_id    text references public.destinations(id) on delete set null,
  place      text not null,
  type       text not null,
  title      text,
  start_date date not null,
  nights     int  not null default 0 check (nights between 0 and 60),
  people     int  not null default 1 check (people between 1 and 20),
  total      int  not null check (total > 0),
  status     text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.favorites (
  agency_id  uuid references public.agencies on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  dest_id    text not null references public.destinations(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, dest_id)
);

-- To'lovlar (daromad shu yerdan hisoblanadi)
create table if not exists public.payments (
  id         bigint generated always as identity primary key,
  agency_id  uuid references public.agencies on delete cascade,
  user_id    uuid not null references auth.users on delete cascade,
  booking_id bigint references public.bookings(id) on delete set null,
  text       text,
  amount     int not null,
  created_at timestamptz not null default now()
);

create table if not exists public.coupons (
  id         bigint generated always as identity primary key,
  agency_id  uuid references public.agencies on delete cascade,
  user_id    uuid not null references auth.users on delete cascade,
  name       text not null,
  code       text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.subscribers (
  agency_id  uuid references public.agencies on delete cascade,
  email      text not null,
  user_id    uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);

-- Kartalar: to'liq raqam saqlanmaydi, faqat birinchi va oxirgi 4 ta raqam
create table if not exists public.cards (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  brand      text not null,
  masked     text not null check (masked ~ '^\d{4} •••• •••• \d{4}$'),
  exp        text not null check (exp ~ '^(0[1-9]|1[0-2])/\d\d$'),
  color      text not null default 'ink',
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id         bigint generated always as identity primary key,
  agency_id  uuid not null references public.agencies on delete cascade,
  title      text not null check (length(title) between 1 and 120),
  text       text not null default '',
  dest_id    text references public.destinations(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.rewards (
  id         bigint generated always as identity primary key,
  agency_id  uuid not null references public.agencies on delete cascade,
  name       text not null check (length(name) between 1 and 80),
  cost       int  not null check (cost > 0),
  icon       text not null default 'gift',
  created_at timestamptz not null default now()
);

-- Mijoz ↔ menejer suhbati
create table if not exists public.messages (
  id         bigint generated always as identity primary key,
  agency_id  uuid not null references public.agencies on delete cascade,
  user_id    uuid not null references auth.users on delete cascade,
  from_admin boolean not null default false,
  text       text not null check (length(text) between 1 and 2000),
  created_at timestamptz not null default now()
);


-- =====================================================================
-- 2. ASOSIY SAYT — SafarGo
-- =====================================================================

insert into public.agencies (slug, name, note, phone, telegram, address, airlines, faq)
values (
  'safargo', 'SafarGo', 'Qishki chegirmalar — 25% gacha!',
  '+998 71 200 00 00', '@safargo_uz', 'Toshkent, Amir Temur ko''chasi',
  array['Uzbekistan Airways', 'Centrum Air', 'Qanot Sharq', 'Turkish Airlines', 'flydubai', 'Air Astana', 'Emirates'],
  jsonb_build_array(
    jsonb_build_object('q', 'Bronni qanday bekor qilaman?', 'a', '«Bronlarim» bo''limida kerakli bron yonidagi «Bekor qilish» tugmasini bosing. To''langan bo''lsa, pul 3–5 ish kunida kartangizga qaytadi.'),
    jsonb_build_object('q', 'Qaysi kartalar qabul qilinadi?', 'a', 'Uzcard, Humo, Visa va Mastercard. Kartani «To''lovlar» bo''limida qo''shasiz.'),
    jsonb_build_object('q', 'Viza bo''yicha yordam berasizmi?', 'a', 'Ha, hujjatlarni yig''ish va topshirishda yordam beramiz. Ba''zi yo''nalishlarga (masalan, Turkiya, Gruziya) O''zbekiston fuqarolariga viza kerak emas.'),
    jsonb_build_object('q', 'Bonus ballar qanday yig''iladi?', 'a', 'Har bir to''langan $1 uchun 1 ball beriladi. Ballarni «Bonuslar» bo''limida sovg''alarga almashtirasiz.'),
    jsonb_build_object('q', 'Narxga nimalar kiradi?', 'a', 'Tur paketda: borish-qaytish aviabileti, mehmonxona (nonushta bilan), aeroport transferi va tibbiy sug''urta.')
  )
)
on conflict (slug) do nothing;


-- =====================================================================
-- 3. ESKI MA'LUMOTLARNI YANGI TUZILMAGA O'TKAZISH
--    (eski bazada bo'lsa — saqlab o'tkaziladi; bo'sh bazada hech narsa qilmaydi)
-- =====================================================================

do $$
declare
  def uuid := (select id from public.agencies where slug = 'safargo');
begin
  -- har bir eski jadvalga agency_id
  alter table public.destinations add column if not exists agency_id uuid references public.agencies on delete cascade;
  alter table public.bookings     add column if not exists agency_id uuid references public.agencies on delete cascade;
  alter table public.favorites    add column if not exists agency_id uuid references public.agencies on delete cascade;
  alter table public.payments     add column if not exists agency_id uuid references public.agencies on delete cascade;
  alter table public.coupons      add column if not exists agency_id uuid references public.agencies on delete cascade;
  alter table public.subscribers  add column if not exists agency_id uuid references public.agencies on delete cascade;

  update public.destinations set agency_id = def where agency_id is null;
  update public.bookings     set agency_id = def where agency_id is null;
  update public.favorites f  set agency_id = coalesce(d.agency_id, def)
    from public.destinations d where d.id = f.dest_id and f.agency_id is null;
  update public.favorites    set agency_id = def where agency_id is null;
  update public.payments     set agency_id = def where agency_id is null;
  update public.coupons      set agency_id = def where agency_id is null;
  update public.subscribers  set agency_id = def where agency_id is null;

  alter table public.destinations alter column agency_id set not null;
  alter table public.bookings     alter column agency_id set not null;
  alter table public.favorites    alter column agency_id set not null;
  alter table public.payments     alter column agency_id set not null;
  alter table public.coupons      alter column agency_id set not null;
  alter table public.subscribers  alter column agency_id set not null;

  alter table public.destinations alter column id
    set default substr(md5(random()::text || clock_timestamp()::text), 1, 12);

  -- obunachilar: har saytda alohida
  alter table public.subscribers drop constraint if exists subscribers_pkey;
  alter table public.subscribers add constraint subscribers_pkey primary key (agency_id, email);

  -- ballar avval profilda edi — endi customers jadvalida
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'profiles' and column_name = 'points') then
    execute format($q$
      insert into public.customers (agency_id, user_id, points, subscribed)
      select %L::uuid, id, greatest(points, 0), subscribed from public.profiles
      on conflict do nothing $q$, def);
    alter table public.profiles drop column if exists points;
    alter table public.profiles drop column if exists subscribed;
  end if;

  -- eski "Bizga yozing" xabarlari suhbatga o'tadi
  if to_regclass('public.contact_messages') is not null then
    execute format($q$
      insert into public.messages (agency_id, user_id, text, created_at)
      select %L::uuid, user_id, left(coalesce(topic || ': ', '') || text, 2000), created_at
      from public.contact_messages where user_id is not null $q$, def);
    drop table public.contact_messages;
  end if;
end $$;

create index if not exists destinations_agency_idx on public.destinations (agency_id);
create index if not exists bookings_agency_idx     on public.bookings (agency_id);
create index if not exists bookings_user_idx       on public.bookings (user_id);
create index if not exists payments_user_idx       on public.payments (user_id);
create index if not exists payments_agency_idx     on public.payments (agency_id);
create index if not exists coupons_user_idx        on public.coupons (user_id);
create index if not exists messages_thread_idx     on public.messages (agency_id, user_id, created_at);


-- =====================================================================
-- 4. YORDAMCHI FUNKSIYALAR VA TRIGGERLAR
-- =====================================================================

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.super_admins where user_id = auth.uid());
$$;

create or replace function public.is_agency_admin(a uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_super_admin()
      or exists (select 1 from public.agencies where id = a and owner_id = auth.uid());
$$;

create or replace function public.my_role(a uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when public.is_super_admin() then 'super'
    when exists (select 1 from public.agencies where id = a and owner_id = auth.uid()) then 'admin'
    else 'customer'
  end;
$$;

-- Ro'yxatdan o'tganda profil yaratish
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- avval ro'yxatdan o'tganlarga ham profil
insert into public.profiles (id, name)
select id, split_part(email, '@', 1) from auth.users
on conflict (id) do nothing;

-- Egasining emaili yozilganda — shu email bilan tasdiqlangan foydalanuvchi bo'lsa, darhol bog'lanadi
create or replace function public.link_agency_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.owner_email is distinct from old.owner_email then
    new.owner_email := nullif(lower(trim(new.owner_email)), '');
    new.owner_id := (select id from auth.users
                     where lower(email) = new.owner_email and email_confirmed_at is not null
                     limit 1);
  end if;
  return new;
end;
$$;

-- Sayt egasi manzil, egasi va holatni o'zgartira olmaydi — faqat super admin
create or replace function public.protect_agency_fields()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null
     and not public.is_super_admin()
     and coalesce(current_setting('safargo.claiming', true), '') <> '1'
     and (new.slug is distinct from old.slug
          or new.owner_email is distinct from old.owner_email
          or new.owner_id is distinct from old.owner_id
          or new.active is distinct from old.active) then
    raise exception 'Bu maydonlarni faqat super admin o''zgartira oladi';
  end if;
  return new;
end;
$$;

drop trigger if exists agencies_a_owner on public.agencies;
create trigger agencies_a_owner before insert or update on public.agencies
  for each row execute function public.link_agency_owner();

drop trigger if exists agencies_b_protect on public.agencies;
create trigger agencies_b_protect before update on public.agencies
  for each row execute function public.protect_agency_fields();

-- Egasi sayt yaratilgandan keyin ro'yxatdan o'tsa — kirganda saytini o'ziga oladi
create or replace function public.claim_agencies()
returns int language plpgsql security definer set search_path = '' as $$
declare
  n int;
begin
  if auth.uid() is null then return 0; end if;
  perform set_config('safargo.claiming', '1', true);
  update public.agencies a set owner_id = u.id
  from auth.users u
  where u.id = auth.uid()
    and u.email_confirmed_at is not null
    and a.owner_id is null
    and a.owner_email = lower(u.email);
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Mijoz saytga birinchi marta kirganda hisob ochiladi
create or replace function public.ensure_customer(a uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Avval tizimga kiring'; end if;
  if not exists (select 1 from public.agencies where id = a and (active or public.is_agency_admin(a))) then
    raise exception 'Sayt topilmadi';
  end if;
  insert into public.customers (agency_id, user_id) values (a, auth.uid())
  on conflict do nothing;
end;
$$;


-- =====================================================================
-- 5. TO'LOV, BEKOR QILISH, SOVG'A, OBUNA
-- =====================================================================

-- To'lash: mijozning o'zi yoki sayt egasi ("ofisda to'landi")
create or replace function public.pay_booking(b_id bigint, card_label text)
returns int language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
begin
  if auth.uid() is null then raise exception 'Avval tizimga kiring'; end if;

  select * into b from public.bookings where id = b_id for update;
  if not found or (b.user_id <> auth.uid() and not public.is_agency_admin(b.agency_id)) then
    raise exception 'Bron topilmadi';
  end if;
  if b.status <> 'pending' then raise exception 'Bu bron to''langan yoki bekor qilingan'; end if;

  update public.bookings set status = 'paid' where id = b_id;
  insert into public.customers (agency_id, user_id, points) values (b.agency_id, b.user_id, b.total)
  on conflict (agency_id, user_id) do update set points = public.customers.points + excluded.points;
  insert into public.payments (user_id, agency_id, booking_id, text, amount)
  values (b.user_id, b.agency_id, b_id,
          b.place || ', ' || lower(b.type) || coalesce(' (' || left(card_label, 40) || ')', ''), b.total);
  return b.total;
end;
$$;

create or replace function public.cancel_booking(b_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
begin
  if auth.uid() is null then raise exception 'Avval tizimga kiring'; end if;

  select * into b from public.bookings where id = b_id for update;
  if not found or (b.user_id <> auth.uid() and not public.is_agency_admin(b.agency_id)) then
    raise exception 'Bron topilmadi';
  end if;
  if b.status = 'cancelled' then raise exception 'Bron allaqachon bekor qilingan'; end if;

  if b.status = 'paid' then
    insert into public.payments (user_id, agency_id, booking_id, text, amount)
    values (b.user_id, b.agency_id, b_id, b.place || ' — qaytarish', -b.total);
    update public.customers set points = greatest(0, points - b.total)
    where agency_id = b.agency_id and user_id = b.user_id;
  end if;

  update public.bookings set status = 'cancelled' where id = b_id;
end;
$$;

drop function if exists public.redeem_reward(int);
create or replace function public.redeem_reward(r_id bigint)
returns text language plpgsql security definer set search_path = '' as $$
declare
  r public.rewards;
  new_code text;
begin
  if auth.uid() is null then raise exception 'Avval tizimga kiring'; end if;

  select * into r from public.rewards where id = r_id;
  if not found then raise exception 'Bunday sovg''a yo''q'; end if;

  update public.customers set points = points - r.cost
  where agency_id = r.agency_id and user_id = auth.uid() and points >= r.cost;
  if not found then raise exception 'Ball yetarli emas'; end if;

  new_code := 'SG-' || upper(substr(md5(random()::text), 1, 5));
  insert into public.coupons (user_id, agency_id, name, code) values (auth.uid(), r.agency_id, r.name, new_code);
  return new_code;
end;
$$;

drop function if exists public.subscribe(text);
create or replace function public.subscribe(a uuid, p_email text)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Avval tizimga kiring'; end if;
  if p_email !~ '^\S+@\S+\.\S+$' then raise exception 'Email noto''g''ri'; end if;
  if exists (select 1 from public.customers where agency_id = a and user_id = auth.uid() and subscribed) then
    raise exception 'Siz allaqachon obuna bo''lgansiz';
  end if;

  insert into public.subscribers (agency_id, email, user_id) values (a, lower(trim(p_email)), auth.uid())
  on conflict do nothing;
  insert into public.customers (agency_id, user_id, subscribed) values (a, auth.uid(), true)
  on conflict (agency_id, user_id) do update set subscribed = true;
  insert into public.coupons (user_id, agency_id, name, code)
  values (auth.uid(), a, 'Birinchi bronga 20% chegirma', 'SG-WELCOME20');
  return 'SG-WELCOME20';
end;
$$;


-- =====================================================================
-- 6. SUPER ADMIN FUNKSIYALARI
-- =====================================================================

-- Hamma saytlar: egasi, mijozlar, bronlar va daromad
drop function if exists public.admin_agencies();
create or replace function public.admin_agencies()
returns table (id uuid, slug text, name text, owner_name text, owner_email text, has_owner boolean, active boolean,
               created_at timestamptz, customers bigint, bookings bigint, revenue bigint)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not public.is_super_admin() then raise exception 'Ruxsat yo''q'; end if;
  return query
    select a.id, a.slug, a.name, a.owner_name, a.owner_email, a.owner_id is not null, a.active, a.created_at,
           (select count(*) from public.customers c where c.agency_id = a.id),
           (select count(*) from public.bookings b where b.agency_id = a.id),
           (select coalesce(sum(p.amount), 0) from public.payments p where p.agency_id = a.id)::bigint
    from public.agencies a
    order by a.created_at;
end;
$$;

-- Yangi sayt + egasining hisobi (email + parol bilan darhol kira oladi)
create or replace function public.create_agency(
  p_name text, p_slug text, p_owner_name text, p_email text, p_password text
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(p_email));
  v_slug  text := lower(trim(p_slug));
  v_owner text := trim(coalesce(p_owner_name, ''));
  v_uid   uuid;
  v_new   boolean := false;
begin
  if not public.is_super_admin() then raise exception 'Ruxsat yo''q'; end if;
  if length(trim(p_name)) < 2 then raise exception 'Agentlik nomini yozing'; end if;
  if v_slug !~ '^[a-z0-9-]{3,30}$' then raise exception 'Sayt manzili 3–30 ta lotin harf, raqam yoki chiziqchadan iborat bo''lsin'; end if;
  if v_email !~ '^\S+@\S+\.\S+$' then raise exception 'Egasining emaili noto''g''ri'; end if;
  if exists (select 1 from public.agencies where slug = v_slug) then
    raise exception 'Bu sayt manzili band — boshqasini tanlang';
  end if;

  select id into v_uid from auth.users where lower(email) = v_email;

  if v_uid is null then
    if coalesce(length(p_password), 0) < 6 then
      raise exception 'Parol kamida 6 ta belgidan iborat bo''lsin';
    end if;
    v_uid := gen_random_uuid();
    v_new := true;

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', v_email,
      extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', v_owner),
      now(), now(), '', '', '', ''
    );

    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', v_email, 'email_verified', true),
      'email', now(), now(), now()
    );
  elsif coalesce(p_password, '') <> '' then
    raise exception 'Bu email bilan hisob allaqachon bor. Parol maydonini bo''sh qoldiring — egasi o''zining eski paroli bilan kiradi';
  end if;

  insert into public.agencies (slug, name, owner_email, owner_name)
  values (v_slug, trim(p_name), v_email, v_owner);

  if v_new and v_owner <> '' then
    update public.profiles set name = v_owner where id = v_uid;
  end if;

  return jsonb_build_object('slug', v_slug, 'new_user', v_new);
end;
$$;

-- Sayt egasi parolini unutsa — super admin yangisini qo'yadi
create or replace function public.set_owner_password(a uuid, p_password text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid;
begin
  if not public.is_super_admin() then raise exception 'Ruxsat yo''q'; end if;
  if coalesce(length(p_password), 0) < 6 then raise exception 'Parol kamida 6 ta belgidan iborat bo''lsin'; end if;

  select owner_id into v_uid from public.agencies where id = a;
  if v_uid is null then raise exception 'Bu saytning egasi hali ulanmagan'; end if;
  if exists (select 1 from public.super_admins where user_id = v_uid) then
    raise exception 'Super admin parolini bu yerdan o''zgartirib bo''lmaydi';
  end if;

  update auth.users
  set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
      updated_at = now()
  where id = v_uid;
end;
$$;


-- =====================================================================
-- 7. XAVFSIZLIK (RLS): har kim faqat o'ziga tegishlisini ko'radi
-- =====================================================================

alter table public.agencies      enable row level security;
alter table public.super_admins  enable row level security;
alter table public.destinations  enable row level security;
alter table public.profiles      enable row level security;
alter table public.customers     enable row level security;
alter table public.bookings      enable row level security;
alter table public.favorites     enable row level security;
alter table public.payments      enable row level security;
alter table public.coupons       enable row level security;
alter table public.subscribers   enable row level security;
alter table public.cards         enable row level security;
alter table public.notifications enable row level security;
alter table public.rewards       enable row level security;
alter table public.messages      enable row level security;

-- eski nomdagi qoidalar
drop policy if exists "destinations_read"         on public.destinations;
drop policy if exists "profiles_read_own"         on public.profiles;
drop policy if exists "profiles_update_own"       on public.profiles;
drop policy if exists "bookings_read_own"         on public.bookings;
drop policy if exists "bookings_insert_own"       on public.bookings;
drop policy if exists "bookings_delete_cancelled" on public.bookings;
drop policy if exists "favorites_read_own"        on public.favorites;
drop policy if exists "favorites_insert_own"      on public.favorites;
drop policy if exists "favorites_delete_own"      on public.favorites;
drop policy if exists "payments_read_own"         on public.payments;
drop policy if exists "coupons_read_own"          on public.coupons;

-- agentliklar
drop policy if exists "agencies_read" on public.agencies;
create policy "agencies_read" on public.agencies for select to anon, authenticated
  using (active or public.is_agency_admin(id));
drop policy if exists "agencies_insert" on public.agencies;
create policy "agencies_insert" on public.agencies for insert to authenticated
  with check (public.is_super_admin());
drop policy if exists "agencies_update" on public.agencies;
create policy "agencies_update" on public.agencies for update to authenticated
  using (public.is_agency_admin(id)) with check (public.is_agency_admin(id));
drop policy if exists "agencies_delete" on public.agencies;
create policy "agencies_delete" on public.agencies for delete to authenticated
  using (public.is_super_admin());

drop policy if exists "super_admins_self" on public.super_admins;
create policy "super_admins_self" on public.super_admins for select to authenticated
  using (user_id = (select auth.uid()));

-- profillar: o'zi + o'z saytidagi mijozlarni sayt egasi ko'radi
drop policy if exists "profiles_read" on public.profiles;
create policy "profiles_read" on public.profiles for select to authenticated
  using (id = (select auth.uid())
         or exists (select 1 from public.customers c
                    where c.user_id = profiles.id and public.is_agency_admin(c.agency_id)));
drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "customers_read" on public.customers;
create policy "customers_read" on public.customers for select to authenticated
  using (user_id = (select auth.uid()) or public.is_agency_admin(agency_id));
drop policy if exists "customers_update_own" on public.customers;
create policy "customers_update_own" on public.customers for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- yo'nalishlar: hamma ko'radi, sayt egasi boshqaradi
drop policy if exists "destinations_read_all" on public.destinations;
create policy "destinations_read_all" on public.destinations for select to anon, authenticated using (true);
drop policy if exists "destinations_write" on public.destinations;
create policy "destinations_write" on public.destinations for all to authenticated
  using (public.is_agency_admin(agency_id)) with check (public.is_agency_admin(agency_id));

-- bronlar
drop policy if exists "bookings_read" on public.bookings;
create policy "bookings_read" on public.bookings for select to authenticated
  using (user_id = (select auth.uid()) or public.is_agency_admin(agency_id));
drop policy if exists "bookings_insert" on public.bookings;
create policy "bookings_insert" on public.bookings for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending'
              and exists (select 1 from public.agencies a where a.id = agency_id and a.active));
drop policy if exists "bookings_delete" on public.bookings;
create policy "bookings_delete" on public.bookings for delete to authenticated
  using ((user_id = (select auth.uid()) and status = 'cancelled') or public.is_agency_admin(agency_id));

-- saqlanganlar, kartalar — faqat o'ziniki
drop policy if exists "favorites_own" on public.favorites;
create policy "favorites_own" on public.favorites for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "cards_own" on public.cards;
create policy "cards_own" on public.cards for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- to'lovlar va kuponlar
drop policy if exists "payments_read" on public.payments;
create policy "payments_read" on public.payments for select to authenticated
  using (user_id = (select auth.uid()) or public.is_agency_admin(agency_id));
drop policy if exists "coupons_read" on public.coupons;
create policy "coupons_read" on public.coupons for select to authenticated
  using (user_id = (select auth.uid()) or public.is_agency_admin(agency_id));

-- bildirishnomalar va sovg'alar
drop policy if exists "notifications_read" on public.notifications;
create policy "notifications_read" on public.notifications for select to anon, authenticated using (true);
drop policy if exists "notifications_write" on public.notifications;
create policy "notifications_write" on public.notifications for all to authenticated
  using (public.is_agency_admin(agency_id)) with check (public.is_agency_admin(agency_id));

drop policy if exists "rewards_read" on public.rewards;
create policy "rewards_read" on public.rewards for select to anon, authenticated using (true);
drop policy if exists "rewards_write" on public.rewards;
create policy "rewards_write" on public.rewards for all to authenticated
  using (public.is_agency_admin(agency_id)) with check (public.is_agency_admin(agency_id));

-- suhbat
drop policy if exists "messages_read" on public.messages;
create policy "messages_read" on public.messages for select to authenticated
  using (user_id = (select auth.uid()) or public.is_agency_admin(agency_id));
drop policy if exists "messages_insert" on public.messages;
create policy "messages_insert" on public.messages for insert to authenticated
  with check ((user_id = (select auth.uid()) and not from_admin)
              or (from_admin and public.is_agency_admin(agency_id)));

drop policy if exists "subscribers_read" on public.subscribers;
create policy "subscribers_read" on public.subscribers for select to authenticated
  using (public.is_agency_admin(agency_id));


-- =====================================================================
-- 8. RUXSATLAR
-- =====================================================================

revoke all on public.agencies, public.super_admins, public.profiles, public.customers, public.cards,
              public.notifications, public.rewards, public.messages, public.subscribers,
              public.destinations, public.bookings, public.favorites, public.payments, public.coupons
  from anon, authenticated;

grant usage on schema public to anon, authenticated;

-- egasining emaili hammaga ko'rinmasligi uchun ustunlar alohida beriladi
grant select (id, slug, name, active, tagline, hero_text, hero_img, note, accent,
              phone, telegram, address, usd_rate, airlines, faq, created_at)
  on public.agencies to anon, authenticated;
grant insert (slug, name, owner_name, owner_email, tagline, hero_text, hero_img, note, accent,
              phone, telegram, address, usd_rate, airlines, faq)
  on public.agencies to authenticated;
grant update (slug, name, owner_name, owner_email, active, tagline, hero_text, hero_img, note, accent,
              phone, telegram, address, usd_rate, airlines, faq)
  on public.agencies to authenticated;
grant delete on public.agencies to authenticated;

grant select on public.super_admins to authenticated;

grant select on public.profiles to authenticated;
grant update (name, phone, currency, notify) on public.profiles to authenticated;

grant select on public.customers to authenticated;
grant update (notes_seen_at, msgs_seen_at) on public.customers to authenticated;

grant select on public.destinations, public.notifications, public.rewards to anon, authenticated;
grant insert, update, delete on public.destinations, public.notifications, public.rewards to authenticated;

grant select, insert, delete on public.bookings to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, insert, delete on public.cards to authenticated;
grant select on public.payments, public.coupons, public.subscribers to authenticated;
grant select, insert on public.messages to authenticated;

revoke execute on function public.pay_booking(bigint, text)                   from public, anon;
revoke execute on function public.cancel_booking(bigint)                      from public, anon;
revoke execute on function public.redeem_reward(bigint)                       from public, anon;
revoke execute on function public.subscribe(uuid, text)                       from public, anon;
revoke execute on function public.admin_agencies()                            from public, anon;
revoke execute on function public.claim_agencies()                            from public, anon;
revoke execute on function public.ensure_customer(uuid)                       from public, anon;
revoke execute on function public.create_agency(text, text, text, text, text) from public, anon;
revoke execute on function public.set_owner_password(uuid, text)              from public, anon;
grant  execute on function public.pay_booking(bigint, text)                   to authenticated;
grant  execute on function public.cancel_booking(bigint)                      to authenticated;
grant  execute on function public.redeem_reward(bigint)                       to authenticated;
grant  execute on function public.subscribe(uuid, text)                       to authenticated;
grant  execute on function public.admin_agencies()                            to authenticated;
grant  execute on function public.claim_agencies()                            to authenticated;
grant  execute on function public.ensure_customer(uuid)                       to authenticated;
grant  execute on function public.create_agency(text, text, text, text, text) to authenticated;
grant  execute on function public.set_owner_password(uuid, text)              to authenticated;
grant  execute on function public.my_role(uuid)                               to anon, authenticated;
grant  execute on function public.is_super_admin()                            to anon, authenticated;
grant  execute on function public.is_agency_admin(uuid)                       to anon, authenticated;
revoke execute on function public.handle_new_user()       from public, anon, authenticated;
revoke execute on function public.link_agency_owner()     from public, anon, authenticated;
revoke execute on function public.protect_agency_fields() from public, anon, authenticated;


-- =====================================================================
-- 9. YO'NALISHLAR — 28 ta (narx: 1 kishi, 5 kecha, dollarda)
-- =====================================================================

insert into public.destinations (id, agency_id, name, country, code, rating, price, off, tags, flight, img, description, sort)
select x.id, a.id, x.name, x.country, x.code, x.rating, x.price, x.off, x.tags, x.flight,
       'https://images.unsplash.com/' || x.photo || '?w=700&q=70&auto=format&fit=crop',
       x.description, x.sort
from public.agencies a,
(values
  -- ---- asosiy 10 ta ----
  ('istanbul', 'Istanbul', 'Turkiya', 'IST', 4.8, 320, 0, '{near,popular}'::text[], '3 s 50 daq',
   'photo-1524231757912-21f4fe3a7200',
   'Ikki qit''a orasidagi shahar. Ayasofya, Bosfor bo''yida kechki sayr va Grand bozor. Birinchi xorijiy safar uchun eng qulay variant.', 1),
  ('dubai', 'Dubay', 'BAA', 'DXB', 4.8, 410, 20, '{near,offer}'::text[], '3 s 30 daq',
   'photo-1512453979798-5ea266f8880c',
   'Burj Xalifa, cho''l safari va dengiz bo''yidagi mehmonxonalar. Qishda havo +25°C atrofida — aynan hozir borish vaqti.', 2),
  ('tbilisi', 'Tbilisi', 'Gruziya', 'TBS', 4.7, 260, 15, '{near,offer}'::text[], '2 s 40 daq',
   'photo-1565008576549-57569a49371d',
   'Eski shahar ko''chalari, oltingugurtli hammomlar va mazali xinkali. Arzon, yaqin va juda samimiy.', 3),
  ('baku', 'Boku', 'Ozarbayjon', 'GYD', 4.6, 240, 0, '{near}'::text[], '2 s 20 daq',
   'photo-1601402277009-6e0e6cb4d1ce',
   'Olov minoralari, Ichari Shahar va Kaspiy bo''yidagi bulvar. Dam olish kunlariga ham yetadi.', 4),
  ('bali', 'Bali', 'Indoneziya', 'DPS', 4.9, 890, 0, '{popular}'::text[], '11 s, 1 ta o''tish',
   'photo-1537996194471-e657df975ab4',
   'Guruch dalalari, ibodatxonalar va okean to''lqinlari. Ubudda yoga, Kutada serfing.', 5),
  ('maldives', 'Maldiv orollari', 'Maldiv', 'MLE', 4.9, 1450, 25, '{popular,offer}'::text[], '6 s 10 daq',
   'photo-1514282401047-d79a71a590e8',
   'Suv ustidagi villalar va moviy laguna. Asal oyi uchun eng yaxshi joy.', 6),
  ('paris', 'Parij', 'Fransiya', 'CDG', 4.7, 760, 0, '{popular}'::text[], '7 s, 1 ta o''tish',
   'photo-1502602898657-3e91760cbb34',
   'Eyfel minorasi, Luvr va Sena bo''yidagi kichik kafelar. Viza hujjatlarini o''zimiz tayyorlaymiz.', 7),
  ('santorini', 'Santorini', 'Gretsiya', 'JTR', 4.8, 820, 10, '{popular,offer}'::text[], '8 s, 1 ta o''tish',
   'photo-1570077188670-e3a8d69ac5ff',
   'Oq uylar, ko''k gumbazlar va Oiyada quyosh botishi.', 8),
  ('rome', 'Rim', 'Italiya', 'FCO', 4.7, 690, 0, '{popular}'::text[], '7 s, 1 ta o''tish',
   'photo-1552832230-c0197dd311b5',
   'Kolizey, Vatikan va eng mazali pasta. Har bir ko''chada tarix.', 9),
  ('tokyo', 'Tokio', 'Yaponiya', 'HND', 4.8, 1180, 0, '{popular}'::text[], '12 s, 1 ta o''tish',
   'photo-1540959733332-eab4deabeeaf',
   'Neon ko''chalar, sushi va sakura. Bir umr esda qoladigan safar.', 10),

  -- ---- keyin qo'shilgan 13 ta ----
  ('edinburgh', 'Edinburg', 'Shotlandiya', 'EDI', 4.8, 780, 0, '{popular}'::text[], '8 s, 1 ta o''tish',
   'photo-1506377585622-bedcbb027afc',
   'Qadimiy qal''a, toshli ko''chalar va yashil tog''lar. Kechqurun shotland musiqasi ostida sayr — unutilmas.', 11),
  ('lapland', 'Laplandiya', 'Finlandiya', 'RVN', 4.9, 1150, 10, '{popular,offer}'::text[], '9 s, 1 ta o''tish',
   'photo-1483347756197-71ef80e95f73',
   'Shimoliy yog''du, Santa Klaus qishlog''i va bug''u chanalarida sayr. Qishki ertak — aynan shu yerda.', 12),
  ('switzerland', 'Shveytsariya Alplari', 'Shveytsariya', 'ZRH', 4.9, 980, 0, '{popular}'::text[], '8 s, 1 ta o''tish',
   'photo-1530122037265-a5f1f91d3b99',
   'Qorli cho''qqilar, sharsharali vodiylar va shinam yog''och uylar. Tog''-chang''i va toza havo.', 13),
  ('iceland', 'Islandiya', 'Islandiya', 'KEF', 4.8, 1250, 0, '{popular}'::text[], '10 s, 1 ta o''tish',
   'photo-1476610182048-b716b8518aae',
   'Sharsharalar, vulqonlar, qaynoq buloqlar va qora qumli plyajlar. Tabiat mo''jizalari oroli.', 14),
  ('norway', 'Norvegiya fyordlari', 'Norvegiya', 'BGO', 4.8, 1050, 0, '{popular}'::text[], '9 s, 1 ta o''tish',
   'photo-1601439678777-b2b3c56fa627',
   'Tik qoyalar orasidagi moviy fyordlar bo''ylab kemada sayr. Yozda — tun bo''yi quyosh.', 15),
  ('egypt', 'Qohira', 'Misr', 'CAI', 4.7, 450, 15, '{near,offer}'::text[], '5 s, 1 ta o''tish',
   'photo-1539650116574-8efeb43e2750',
   'Giza ehromlari, Sfinks va Nil bo''yidagi kechki sayr. Qishda ham iliq.', 16),
  ('london', 'London', 'Buyuk Britaniya', 'LHR', 4.7, 820, 0, '{popular}'::text[], '7 s 10 daq',
   'photo-1513635269975-59663e0ac1ad',
   'Tauer ko''prigi, Big Ben, muzeylar va Temza bo''yidagi sayr. Viza hujjatlarini o''zimiz tayyorlaymiz.', 17),
  ('barcelona', 'Barselona', 'Ispaniya', 'BCN', 4.8, 740, 0, '{popular}'::text[], '8 s, 1 ta o''tish',
   'photo-1583422409516-2895a77efded',
   'Gaudi binolari, Sagrada Familia va O''rta yer dengizi plyajlari. Tapas va flamenko.', 18),
  ('prague', 'Praga', 'Chexiya', 'PRG', 4.8, 590, 10, '{offer}'::text[], '7 s, 1 ta o''tish',
   'photo-1519677100203-a0e668c92439',
   'Karl ko''prigi, qizil tomli eski shahar va ertakdagi kabi qasrlar. Yevropaning eng arzon go''zal shahri.', 19),
  ('newyork', 'Nyu-York', 'AQSH', 'JFK', 4.7, 1350, 0, '{popular}'::text[], '13 s, 1 ta o''tish',
   'photo-1496442226666-8d4d0e62e6e9',
   'Tayms-skver, Ozodlik haykali va Markaziy park. Hech qachon uxlamaydigan shahar.', 20),
  ('kualalumpur', 'Kuala-Lumpur', 'Malayziya', 'KUL', 4.7, 690, 0, '{popular}'::text[], '7 s 30 daq',
   'photo-1596422846543-75c6fc197f07',
   'Petronas egizak minoralari, tropik bog''lar va mazali ko''cha taomlari. Langkavi orollariga ham yaqin.', 21),
  ('krabi', 'Krabi', 'Tailand', 'KBV', 4.8, 760, 15, '{popular,offer}'::text[], '9 s, 1 ta o''tish',
   'photo-1552465011-b4e21bf6e79a',
   'Ohaktosh qoyalar, zumrad dengiz va an''anaviy qayiqlarda orollar bo''ylab sayr.', 22),
  ('lisbon', 'Lissabon', 'Portugaliya', 'LIS', 4.7, 680, 0, '{}'::text[], '9 s, 1 ta o''tish',
   'photo-1585208798174-6cedd86e019a',
   'Sariq tramvaylar, tepaliklardagi rang-barang uylar va okean bo''yidagi quyosh botishi.', 23),

  -- ---- YANGI 5 ta ----
  ('amsterdam', 'Amsterdam', 'Niderlandiya', 'AMS', 4.8, 720, 0, '{popular}'::text[], '7 s, 1 ta o''tish',
   'photo-1534351590666-13e3e96b5017',
   'Kanallar bo''ylab qayiqda sayr, velosipedlar, lola dalalari va Van Gog muzeyi.', 24),
  ('singapore', 'Singapur', 'Singapur', 'SIN', 4.9, 980, 10, '{popular,offer}'::text[], '9 s, 1 ta o''tish',
   'photo-1525625293386-3f8f99389edd',
   'Marina Bay Sands, kechki yorug''lik shousi va "Bog''lar ko''rfazi". Eng toza va zamonaviy shahar.', 25),
  ('venice', 'Venetsiya', 'Italiya', 'VCE', 4.8, 790, 0, '{popular}'::text[], '7 s, 1 ta o''tish',
   'photo-1514890547357-a9ee288728e0',
   'Suv ustidagi shahar: gondolada sayr, Rialto ko''prigi va San-Marko maydoni.', 26),
  ('seoul', 'Seul', 'Janubiy Koreya', 'ICN', 4.8, 940, 0, '{popular}'::text[], '7 s 20 daq',
   'photo-1538485399081-7191377e8241',
   'Neon ko''chalar, qadimiy saroylar, K-pop va mazali koreys taomlari. Toshkentdan to''g''ridan-to''g''ri reys.', 27),
  ('halong', 'Xalong ko''rfazi', 'Vyetnam', 'HAN', 4.8, 830, 15, '{offer}'::text[], '9 s, 1 ta o''tish',
   'photo-1528127269322-539801943592',
   'Zumrad suv ustida minglab ohaktosh orollar. Kemada tunash va g''orlarga sayohat.', 28)
) as x(id, name, country, code, rating, price, off, tags, flight, photo, description, sort)
where a.slug = 'safargo'
on conflict (id) do nothing;


-- =====================================================================
-- 10. SOVG'ALAR VA BILDIRISHNOMALAR (SafarGo)
-- =====================================================================

insert into public.rewards (agency_id, name, cost, icon)
select a.id, x.name, x.cost, x.icon
from public.agencies a,
     (values ('Qo''shimcha 10 kg bagaj', 600, 'ticket'),
             ('Aeroportda biznes-zal', 1500, 'plane'),
             ('$50 chegirma kuponi', 2000, 'gift'),
             ('Mehmonxonada 1 kecha bepul', 3500, 'bed')) as x(name, cost, icon)
where a.slug = 'safargo'
  and not exists (select 1 from public.rewards r where r.agency_id = a.id);

insert into public.notifications (agency_id, title, text, dest_id)
select a.id, x.title, x.text, x.dest
from public.agencies a,
     (values ('Dubay — 20% chegirma', 'Taklif 31-dekabrgacha amal qiladi', 'dubai'),
             ('Har $1 uchun 1 bonus ball', 'Ballarni «Bonuslar» bo''limida sovg''aga almashtiring', null),
             ('5 ta yangi yo''nalish!', 'Amsterdam, Singapur, Venetsiya, Seul va Xalong ko''rfazi qo''shildi', 'singapore')) as x(title, text, dest)
where a.slug = 'safargo'
  and not exists (select 1 from public.notifications n where n.agency_id = a.id and n.title = x.title);


-- =====================================================================
-- 11. SIZ — SUPER ADMIN (faqat shu email)
-- =====================================================================

update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where lower(email) = lower('ansorbek025@gmail.com');

insert into public.super_admins (user_id)
select id from auth.users where lower(email) = lower('ansorbek025@gmail.com')
on conflict do nothing;


-- =====================================================================
-- 12. TEKSHIRISH — pastda bitta qator chiqadi
--     yonalishlar = 28 (yoki ko'proq), super_admin = true bo'lsa — hammasi joyida
-- =====================================================================

select
  (select count(*) from public.agencies)                                         as saytlar,
  (select count(*) from public.destinations d join public.agencies a on a.id = d.agency_id
    where a.slug = 'safargo')                                                     as yonalishlar,
  (select count(*) from public.rewards)                                          as sovgalar,
  (select count(*) from public.bookings)                                         as bronlar,
  (select coalesce(sum(amount), 0) from public.payments)                         as daromad_usd,
  exists (select 1 from public.super_admins s join auth.users u on u.id = s.user_id
          where lower(u.email) = lower('ansorbek025@gmail.com'))                 as super_admin;
