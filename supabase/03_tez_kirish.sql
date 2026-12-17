-- Emailni qo'lda tasdiqlash va super admin qilish.
-- Supabase → SQL Editor → New query → shu faylni joylashtiring → Run

-- 1. Emailni tasdiqlangan deb belgilash (tasdiqlash xatini kutmasdan kirish uchun)
update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where lower(email) = lower('ansorbek025@gmail.com');

-- 2. Super admin qilish
insert into public.super_admins (user_id)
select id from auth.users where lower(email) = lower('ansorbek025@gmail.com')
on conflict do nothing;

-- 3. Tekshirish: pastda bitta qator chiqishi va ikkala ustunda "true" bo'lishi kerak
select email,
       email_confirmed_at is not null as tasdiqlangan,
       exists (select 1 from public.super_admins s where s.user_id = u.id) as super_admin
from auth.users u
where lower(email) = lower('ansorbek025@gmail.com');
