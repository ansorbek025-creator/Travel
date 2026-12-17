-- !!! BU FAYL ALLAQACHON ISHGA TUSHIRILGAN — QAYTA ISHGA TUSHIRMANG !!!
-- (Agar tasodifan ishga tushsa, keyin 04_owner_accounts.sql ni ham qayta ishga tushiring.)
--
-- =====================================================================
--  SafarGo — 2-qadam: har bir mijozga alohida sayt + super admin
--
--  schema.sql dan KEYIN ishga tushiring:
--    Supabase → SQL Editor → New query → shu faylni to'liq joylashtiring → Run
--
--  Mavjud ma'lumotlar o'chmaydi — hammasi "safargo" saytiga biriktiriladi.
--  Faylni qayta ishga tushirsa ham bo'ladi.
--
--  !!! ENG PASTDAGI emailni o'zingiznikiga almashtiring — siz super admin bo'lasiz.
-- =====================================================================


-- ---------- 1. AGENTLIKLAR (har biri — alohida sayt) ----------

create table if not exists public.agencies (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]{3,30}$'),  -- sayt manzili: index.html?a=slug
  name        text not null check (length(name) between 2 and 40),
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

-- Birinchi sayt — hozirgi SafarGo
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


-- ---------- 2. YANGI JADVALLAR ----------

create table if not exists public.super_admins (
  user_id    uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

-- Mijozning shu saytdagi hisobi (har saytda ballar alohida)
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
  user_id    uuid not null references auth.users on delete cascade,  -- suhbat qaysi mijozniki
  from_admin boolean not null default false,
  text       text not null check (length(text) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists messages_thread_idx on public.messages (agency_id, user_id, created_at);


-- ---------- 3. ESKI JADVALLARGA agency_id QO'SHISH ----------

do $$
declare
  def uuid := (select id from public.agencies where slug = 'safargo');
begin
  -- yo'nalishlar
  alter table public.destinations add column if not exists agency_id uuid references public.agencies on delete cascade;
  update public.destinations set agency_id = def where agency_id is null;
  alter table public.destinations alter column agency_id set not null;
  alter table public.destinations alter column id set default substr(md5(random()::text || clock_timestamp()::text), 1, 12);

  -- bronlar
  alter table public.bookings add column if not exists agency_id uuid references public.agencies on delete cascade;
  update public.bookings set agency_id = def where agency_id is null;
  alter table public.bookings alter column agency_id set not null;

  -- saqlanganlar
  alter table public.favorites add column if not exists agency_id uuid references public.agencies on delete cascade;
  update public.favorites f set agency_id = d.agency_id from public.destinations d where d.id = f.dest_id and f.agency_id is null;
  alter table public.favorites alter column agency_id set not null;

  -- to'lovlar
  alter table public.payments add column if not exists agency_id uuid references public.agencies on delete cascade;
  update public.payments set agency_id = def where agency_id is null;
  alter table public.payments alter column agency_id set not null;

  -- kuponlar
  alter table public.coupons add column if not exists agency_id uuid references public.agencies on delete cascade;
  update public.coupons set agency_id = def where agency_id is null;
  alter table public.coupons alter column agency_id set not null;

  -- obunachilar: endi har saytda alohida
  alter table public.subscribers add column if not exists agency_id uuid references public.agencies on delete cascade;
  update public.subscribers set agency_id = def where agency_id is null;
  alter table public.subscribers alter column agency_id set not null;
  alter table public.subscribers drop constraint if exists subscribers_pkey;
  alter table public.subscribers add primary key (agency_id, email);

  -- ballar profilda edi — endi customers jadvalida (har sayt uchun alohida)
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'profiles' and column_name = 'points') then
    execute format($q$
      insert into public.customers (agency_id, user_id, points, subscribed)
      select %L::uuid, id, points, subscribed from public.profiles
      on conflict do nothing $q$, def);
    alter table public.profiles drop column points;
    alter table public.profiles drop column subscribed;
  end if;

  -- "Bizga yozing" xabarlari endi suhbatga o'tadi
  if to_regclass('public.contact_messages') is not null then
    insert into public.messages (agency_id, user_id, text, created_at)
    select def, user_id, left(coalesce(topic || ': ', '') || text, 2000), created_at
    from public.contact_messages where user_id is not null;
    drop table public.contact_messages;
  end if;
end $$;

create index if not exists destinations_agency_idx on public.destinations (agency_id);
create index if not exists bookings_agency_idx     on public.bookings (agency_id);


-- ---------- 4. YORDAMCHI FUNKSIYALAR ----------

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

-- Sayt egasi o'z saytining manzili, egasi va holatini o'zgartira olmaydi — faqat super admin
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

-- Egasi sayt yaratilgandan keyin ro'yxatdan o'tsa — kirganda saytini "o'ziga oladi"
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


-- ---------- 5. XAVFSIZLIK (RLS) ----------

alter table public.agencies      enable row level security;
alter table public.super_admins  enable row level security;
alter table public.customers     enable row level security;
alter table public.cards         enable row level security;
alter table public.notifications enable row level security;
alter table public.rewards       enable row level security;
alter table public.messages      enable row level security;

-- eski qoidalarni olib tashlaymiz
drop policy if exists "destinations_read"         on public.destinations;
drop policy if exists "profiles_read_own"         on public.profiles;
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

drop policy if exists "customers_read" on public.customers;
create policy "customers_read" on public.customers for select to authenticated
  using (user_id = (select auth.uid()) or public.is_agency_admin(agency_id));
drop policy if exists "customers_update_own" on public.customers;
create policy "customers_update_own" on public.customers for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- yo'nalishlar: hamma ko'radi, faqat sayt egasi o'zgartiradi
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

drop policy if exists "payments_read" on public.payments;
create policy "payments_read" on public.payments for select to authenticated
  using (user_id = (select auth.uid()) or public.is_agency_admin(agency_id));
drop policy if exists "coupons_read" on public.coupons;
create policy "coupons_read" on public.coupons for select to authenticated
  using (user_id = (select auth.uid()) or public.is_agency_admin(agency_id));

-- bildirishnomalar va sovg'alar: hamma ko'radi, sayt egasi boshqaradi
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


-- ---------- 6. RUXSATLAR ----------

revoke all on public.agencies, public.super_admins, public.customers, public.cards,
              public.notifications, public.rewards, public.messages, public.subscribers,
              public.destinations, public.bookings, public.favorites, public.payments, public.coupons
  from anon, authenticated;

grant usage on schema public to anon, authenticated;

-- egasining emaili hammaga ko'rinmasligi uchun ustunlar alohida beriladi
grant select (id, slug, name, active, tagline, hero_text, hero_img, note, accent,
              phone, telegram, address, usd_rate, airlines, faq, created_at)
  on public.agencies to anon, authenticated;
grant insert (slug, name, owner_email, tagline, hero_text, hero_img, note, accent,
              phone, telegram, address, usd_rate, airlines, faq)
  on public.agencies to authenticated;
grant update (slug, name, owner_email, active, tagline, hero_text, hero_img, note, accent,
              phone, telegram, address, usd_rate, airlines, faq)
  on public.agencies to authenticated;
grant delete on public.agencies to authenticated;

grant select on public.super_admins to authenticated;
grant select on public.customers to authenticated;
grant update (notes_seen_at, msgs_seen_at) on public.customers to authenticated;

grant select on public.destinations, public.notifications, public.rewards to anon, authenticated;
grant insert, update, delete on public.destinations, public.notifications, public.rewards to authenticated;

grant select, insert, delete on public.bookings to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, insert, delete on public.cards to authenticated;
grant select on public.payments, public.coupons, public.subscribers to authenticated;
grant select, insert on public.messages to authenticated;


-- ---------- 7. FUNKSIYALAR (to'lov, bekor qilish, sovg'a, obuna) ----------

-- To'lash: mijozning o'zi yoki sayt egasi ("ofisda to'landi") chaqira oladi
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

-- Super admin uchun: hamma saytlar va ularning statistikasi
-- (04-fayl bu funksiyani kengaytiradi — shuning uchun avval o'chirib, keyin yaratamiz)
drop function if exists public.admin_agencies();
create or replace function public.admin_agencies()
returns table (id uuid, slug text, name text, owner_email text, has_owner boolean, active boolean,
               created_at timestamptz, customers bigint, bookings bigint, revenue bigint)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not public.is_super_admin() then raise exception 'Ruxsat yo''q'; end if;
  return query
    select a.id, a.slug, a.name, a.owner_email, a.owner_id is not null, a.active, a.created_at,
           (select count(*) from public.customers c where c.agency_id = a.id),
           (select count(*) from public.bookings b where b.agency_id = a.id),
           (select coalesce(sum(p.amount), 0) from public.payments p where p.agency_id = a.id)::bigint
    from public.agencies a
    order by a.created_at;
end;
$$;

revoke execute on function public.pay_booking(bigint, text)  from public, anon;
revoke execute on function public.cancel_booking(bigint)     from public, anon;
revoke execute on function public.redeem_reward(bigint)      from public, anon;
revoke execute on function public.subscribe(uuid, text)      from public, anon;
revoke execute on function public.admin_agencies()           from public, anon;
revoke execute on function public.claim_agencies()           from public, anon;
revoke execute on function public.ensure_customer(uuid)      from public, anon;
grant  execute on function public.pay_booking(bigint, text)  to authenticated;
grant  execute on function public.cancel_booking(bigint)     to authenticated;
grant  execute on function public.redeem_reward(bigint)      to authenticated;
grant  execute on function public.subscribe(uuid, text)      to authenticated;
grant  execute on function public.admin_agencies()           to authenticated;
grant  execute on function public.claim_agencies()           to authenticated;
grant  execute on function public.ensure_customer(uuid)      to authenticated;
grant  execute on function public.my_role(uuid)              to authenticated;
revoke execute on function public.link_agency_owner()        from public, anon, authenticated;
revoke execute on function public.protect_agency_fields()    from public, anon, authenticated;


-- ---------- 8. SafarGo uchun boshlang'ich bildirishnoma va sovg'alar ----------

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
             ('Har $1 uchun 1 bonus ball', 'Ballarni «Bonuslar» bo''limida sovg''aga almashtiring', null)) as x(title, text, dest)
where a.slug = 'safargo'
  and not exists (select 1 from public.notifications n where n.agency_id = a.id);


-- ---------- 9. O'ZINGIZNI SUPER ADMIN QILING ----------
-- Avval saytda shu email bilan ro'yxatdan o'ting, keyin pastdagi emailni almashtirib, Run bosing.

insert into public.super_admins (user_id)
select id from auth.users where lower(email) = lower('SIZNING_EMAILINGIZ@gmail.com')
on conflict do nothing;
