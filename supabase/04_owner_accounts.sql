-- =====================================================================
--  4-qadam: Super admin sayt yaratganda egasiga email + parol bilan hisob ochadi
--  Supabase → SQL Editor → New query → shu faylni joylashtiring → Run
--  Qayta ishga tushirsa ham bo'ladi.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

alter table public.agencies add column if not exists owner_name text not null default '';


-- Yangi sayt + egasining hisobi (faqat super admin chaqira oladi)
create or replace function public.create_agency(
  p_name text, p_slug text, p_owner_name text, p_email text, p_password text
)
returns jsonb
language plpgsql
security definer set search_path = ''
as $$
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
    -- yangi hisob: darhol tasdiqlangan, email xat yuborilmaydi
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

  -- egasi trigger orqali avtomatik bog'lanadi (email tasdiqlangan bo'lsa)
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
returns void
language plpgsql
security definer set search_path = ''
as $$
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


-- Saytlar ro'yxati endi egasining ismi bilan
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

grant update (owner_name) on public.agencies to authenticated;

revoke execute on function public.create_agency(text, text, text, text, text) from public, anon;
revoke execute on function public.set_owner_password(uuid, text)            from public, anon;
revoke execute on function public.admin_agencies()                          from public, anon;
grant  execute on function public.create_agency(text, text, text, text, text) to authenticated;
grant  execute on function public.set_owner_password(uuid, text)            to authenticated;
grant  execute on function public.admin_agencies()                          to authenticated;
