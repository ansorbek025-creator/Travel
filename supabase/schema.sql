-- !!! BU FAYL ALLAQACHON ISHGA TUSHIRILGAN — QAYTA ISHGA TUSHIRMANG !!!
-- (02_multi_agency.sql dan keyin bu fayl xato beradi. Kerakli fayl: 03_tez_kirish.sql)
--
-- =====================================================================
--  SafarGo — Supabase ma'lumotlar bazasi
--  Qanday ishlatiladi:
--    Supabase → SQL Editor → New query → shu faylni to'liq joylashtiring → Run
--  Faylni qayta ishga tushirsa ham bo'ladi (hech narsa ikki marta yaratilmaydi).
-- =====================================================================


-- ---------- JADVALLAR ----------

-- Yo'nalishlar (narxlarni shu yerdan o'zgartirasiz: Table Editor → destinations)
create table if not exists public.destinations (
  id          text primary key,
  name        text not null,
  country     text not null,
  code        text,
  rating      numeric(2,1) not null default 4.5,
  price       int  not null check (price > 0),        -- 1 kishi, 5 kecha, dollarda
  off         int  not null default 0 check (off between 0 and 90), -- chegirma, %
  tags        text[] not null default '{}',           -- popular / near / offer
  flight      text,
  img         text,
  description text,
  sort        int  not null default 0
);

-- Foydalanuvchi profili (ro'yxatdan o'tganda avtomatik yaratiladi)
create table if not exists public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  name       text not null default '',
  phone      text not null default '',
  points     int  not null default 0,
  currency   text not null default 'USD' check (currency in ('USD', 'UZS')),
  notify     boolean not null default true,
  subscribed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id         bigint generated always as identity primary key,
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
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  dest_id    text not null references public.destinations(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, dest_id)
);

create table if not exists public.payments (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users on delete cascade,
  booking_id bigint references public.bookings(id) on delete set null,
  text       text,
  amount     int not null,              -- manfiy bo'lsa — pul qaytarilgan
  created_at timestamptz not null default now()
);

create table if not exists public.coupons (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users on delete cascade,
  name       text not null,
  code       text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.subscribers (
  email      text primary key,
  user_id    uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);

-- "Bizga yozing" formasi va xabarlarga javoblar shu yerga tushadi
create table if not exists public.contact_messages (
  id         bigint generated always as identity primary key,
  user_id    uuid default auth.uid() references auth.users on delete set null,
  name       text,
  topic      text,
  text       text not null check (length(text) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists bookings_user_idx on public.bookings(user_id);
create index if not exists payments_user_idx on public.payments(user_id);
create index if not exists coupons_user_idx  on public.coupons(user_id);


-- ---------- XAVFSIZLIK (RLS): har kim faqat o'z ma'lumotini ko'radi ----------

alter table public.destinations     enable row level security;
alter table public.profiles         enable row level security;
alter table public.bookings         enable row level security;
alter table public.favorites        enable row level security;
alter table public.payments         enable row level security;
alter table public.coupons          enable row level security;
alter table public.subscribers      enable row level security;
alter table public.contact_messages enable row level security;

drop policy if exists "destinations_read" on public.destinations;
create policy "destinations_read" on public.destinations
  for select to anon, authenticated using (true);

drop policy if exists "profiles_read_own" on public.profiles;
create policy "profiles_read_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "bookings_read_own" on public.bookings;
create policy "bookings_read_own" on public.bookings
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "bookings_insert_own" on public.bookings;
create policy "bookings_insert_own" on public.bookings
  for insert to authenticated with check ((select auth.uid()) = user_id and status = 'pending');

drop policy if exists "bookings_delete_cancelled" on public.bookings;
create policy "bookings_delete_cancelled" on public.bookings
  for delete to authenticated using ((select auth.uid()) = user_id and status = 'cancelled');

drop policy if exists "favorites_read_own" on public.favorites;
create policy "favorites_read_own" on public.favorites
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "favorites_insert_own" on public.favorites;
create policy "favorites_insert_own" on public.favorites
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "favorites_delete_own" on public.favorites;
create policy "favorites_delete_own" on public.favorites
  for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "payments_read_own" on public.payments;
create policy "payments_read_own" on public.payments
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "coupons_read_own" on public.coupons;
create policy "coupons_read_own" on public.coupons
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "contact_insert_own" on public.contact_messages;
create policy "contact_insert_own" on public.contact_messages
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- Ruxsatlar. Ballar, to'lov holati va kuponlarni foydalanuvchi o'zi o'zgartira olmaydi —
-- faqat pastdagi funksiyalar orqali.
grant usage on schema public to anon, authenticated;
grant select on public.destinations to anon, authenticated;

revoke update on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, phone, currency, notify) on public.profiles to authenticated;

revoke update on public.bookings from anon, authenticated;
grant select, insert, delete on public.bookings to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select on public.payments, public.coupons to authenticated;
grant insert on public.contact_messages to authenticated;


-- ---------- Ro'yxatdan o'tganda profil yaratish ----------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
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

-- shu fayldan oldin ro'yxatdan o'tganlar uchun ham profil
insert into public.profiles (id, name)
select id, split_part(email, '@', 1) from auth.users
on conflict (id) do nothing;


-- ---------- FUNKSIYALAR (sayt shularni chaqiradi) ----------

-- Bronni to'lash: holat "paid" bo'ladi, ball qo'shiladi, to'lov tarixiga yoziladi
create or replace function public.pay_booking(b_id bigint, card_label text)
returns int
language plpgsql
security definer set search_path = ''
as $$
declare
  b public.bookings;
begin
  if auth.uid() is null then raise exception 'Avval tizimga kiring'; end if;

  select * into b from public.bookings
  where id = b_id and user_id = auth.uid()
  for update;

  if not found then raise exception 'Bron topilmadi'; end if;
  if b.status <> 'pending' then raise exception 'Bu bron to''langan yoki bekor qilingan'; end if;

  update public.bookings set status = 'paid' where id = b_id;
  update public.profiles set points = points + b.total where id = auth.uid();
  insert into public.payments (user_id, booking_id, text, amount)
  values (auth.uid(), b_id, b.place || ', ' || lower(b.type) || coalesce(' (' || left(card_label, 40) || ')', ''), b.total);

  return b.total; -- qo'shilgan ball
end;
$$;

-- Bronni bekor qilish: to'langan bo'lsa pul qaytariladi va ball ayiriladi
create or replace function public.cancel_booking(b_id bigint)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  b public.bookings;
begin
  if auth.uid() is null then raise exception 'Avval tizimga kiring'; end if;

  select * into b from public.bookings
  where id = b_id and user_id = auth.uid()
  for update;

  if not found then raise exception 'Bron topilmadi'; end if;
  if b.status = 'cancelled' then raise exception 'Bron allaqachon bekor qilingan'; end if;

  if b.status = 'paid' then
    insert into public.payments (user_id, booking_id, text, amount)
    values (auth.uid(), b_id, b.place || ' — qaytarish', -b.total);
    update public.profiles set points = greatest(0, points - b.total) where id = auth.uid();
  end if;

  update public.bookings set status = 'cancelled' where id = b_id;
end;
$$;

-- Ballarni sovg'aga almashtirish. Narxlar shu yerda — saytdan o'zgartirib bo'lmaydi.
create or replace function public.redeem_reward(r_id int)
returns text
language plpgsql
security definer set search_path = ''
as $$
declare
  r_name text;
  r_cost int;
  new_code text;
begin
  if auth.uid() is null then raise exception 'Avval tizimga kiring'; end if;

  select x.name, x.cost into r_name, r_cost
  from (values
    (0, 'Qo''shimcha 10 kg bagaj', 600),
    (1, 'Aeroportda biznes-zal', 1500),
    (2, '$50 chegirma kuponi', 2000),
    (3, 'Mehmonxonada 1 kecha bepul', 3500)
  ) as x(id, name, cost)
  where x.id = r_id;

  if r_cost is null then raise exception 'Bunday sovg''a yo''q'; end if;

  update public.profiles set points = points - r_cost
  where id = auth.uid() and points >= r_cost;
  if not found then raise exception 'Ball yetarli emas'; end if;

  new_code := 'SG-' || upper(substr(md5(random()::text), 1, 5));
  insert into public.coupons (user_id, name, code) values (auth.uid(), r_name, new_code);
  return new_code;
end;
$$;

-- Email obunasi: bir marta 20% kupon beriladi
create or replace function public.subscribe(p_email text)
returns text
language plpgsql
security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Avval tizimga kiring'; end if;
  if p_email !~ '^\S+@\S+\.\S+$' then raise exception 'Email noto''g''ri'; end if;
  if exists (select 1 from public.profiles where id = auth.uid() and subscribed) then
    raise exception 'Siz allaqachon obuna bo''lgansiz';
  end if;

  insert into public.subscribers (email, user_id) values (lower(trim(p_email)), auth.uid())
  on conflict (email) do nothing;
  update public.profiles set subscribed = true where id = auth.uid();
  insert into public.coupons (user_id, name, code)
  values (auth.uid(), 'Birinchi bronga 20% chegirma', 'SG-WELCOME20');
  return 'SG-WELCOME20';
end;
$$;

revoke execute on function public.pay_booking(bigint, text) from public, anon;
revoke execute on function public.cancel_booking(bigint)    from public, anon;
revoke execute on function public.redeem_reward(int)        from public, anon;
revoke execute on function public.subscribe(text)           from public, anon;
grant  execute on function public.pay_booking(bigint, text) to authenticated;
grant  execute on function public.cancel_booking(bigint)    to authenticated;
grant  execute on function public.redeem_reward(int)        to authenticated;
grant  execute on function public.subscribe(text)           to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;


-- ---------- BOSHLANG'ICH YO'NALISHLAR ----------

insert into public.destinations (id, name, country, code, rating, price, off, tags, flight, img, description, sort) values
('istanbul', 'Istanbul', 'Turkiya', 'IST', 4.8, 320, 0, '{near,popular}', '3 s 50 daq',
 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=700&q=70&auto=format&fit=crop',
 'Ikki qit''a orasidagi shahar. Ayasofya, Bosfor bo''yida kechki sayr va Grand bozor. Birinchi xorijiy safar uchun eng qulay variant.', 1),
('dubai', 'Dubay', 'BAA', 'DXB', 4.8, 410, 20, '{near,offer}', '3 s 30 daq',
 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=700&q=70&auto=format&fit=crop',
 'Burj Xalifa, cho''l safari va dengiz bo''yidagi mehmonxonalar. Qishda havo +25°C atrofida — aynan hozir borish vaqti.', 2),
('tbilisi', 'Tbilisi', 'Gruziya', 'TBS', 4.7, 260, 15, '{near,offer}', '2 s 40 daq',
 'https://images.unsplash.com/photo-1565008576549-57569a49371d?w=700&q=70&auto=format&fit=crop',
 'Eski shahar ko''chalari, oltingugurtli hammomlar va mazali xinkali. Arzon, yaqin va juda samimiy.', 3),
('baku', 'Boku', 'Ozarbayjon', 'GYD', 4.6, 240, 0, '{near}', '2 s 20 daq',
 'https://images.unsplash.com/photo-1601402277009-6e0e6cb4d1ce?w=700&q=70&auto=format&fit=crop',
 'Olov minoralari, Ichari Shahar va Kaspiy bo''yidagi bulvar. Dam olish kunlariga ham yetadi.', 4),
('bali', 'Bali', 'Indoneziya', 'DPS', 4.9, 890, 0, '{popular}', '11 s, 1 ta o''tish',
 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=700&q=70&auto=format&fit=crop',
 'Guruch dalalari, ibodatxonalar va okean to''lqinlari. Ubudda yoga, Kutada serfing.', 5),
('maldives', 'Maldiv orollari', 'Maldiv', 'MLE', 4.9, 1450, 25, '{popular,offer}', '6 s 10 daq',
 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=700&q=70&auto=format&fit=crop',
 'Suv ustidagi villalar va moviy laguna. Asal oyi uchun eng yaxshi joy.', 6),
('paris', 'Parij', 'Fransiya', 'CDG', 4.7, 760, 0, '{popular}', '7 s, 1 ta o''tish',
 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=700&q=70&auto=format&fit=crop',
 'Eyfel minorasi, Luvr va Sena bo''yidagi kichik kafelar. Viza hujjatlarini o''zimiz tayyorlaymiz.', 7),
('santorini', 'Santorini', 'Gretsiya', 'JTR', 4.8, 820, 10, '{popular,offer}', '8 s, 1 ta o''tish',
 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=700&q=70&auto=format&fit=crop',
 'Oq uylar, ko''k gumbazlar va Oiyada quyosh botishi.', 8),
('rome', 'Rim', 'Italiya', 'FCO', 4.7, 690, 0, '{popular}', '7 s, 1 ta o''tish',
 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=700&q=70&auto=format&fit=crop',
 'Kolizey, Vatikan va eng mazali pasta. Har bir ko''chada tarix.', 9),
('tokyo', 'Tokio', 'Yaponiya', 'HND', 4.8, 1180, 0, '{popular}', '12 s, 1 ta o''tish',
 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=700&q=70&auto=format&fit=crop',
 'Neon ko''chalar, sushi va sakura. Bir umr esda qoladigan safar.', 10)
on conflict (id) do nothing;
