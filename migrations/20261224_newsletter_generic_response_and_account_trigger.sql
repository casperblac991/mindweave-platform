-- Run ONCE in Supabase SQL Editor (project mtirzcuntupkuavmjtcv), in the
-- browser, signed in as the project owner. This file is published in the
-- repo only; Muse cannot run it against the live database from here.
-- Safe to run after the 2026-12-24 frontend deploy: the new frontend
-- ignores the RPC status, always requests the confirmation email, and
-- shows one generic message. Running this before that deploy also does
-- not break double opt-in (old frontend treats 'received' as pending and
-- requests confirmation; already-confirmed addresses simply get no new
-- confirmation email from the Edge Function).
--
-- 1) Generic newsletter RPC response (anti-enumeration).
--    Before: subscribe_to_newsletter returned (email, is_active, status),
--    so anyone could probe an address and learn whether it was already
--    a confirmed subscriber. After: every valid, consented request
--    returns the same single row (ok=true, status='received'), whether
--    the address is new, pending, already confirmed, or re-subscribing
--    after unsubscribe. Internal behaviour is unchanged from
--    20261224_consent_version_resources_offers.sql: new/re-subscribing
--    addresses stay pending + is_active=false until the double opt-in
--    confirmation link is clicked; a confirmed+active subscriber stays
--    confirmed+active and is not downgraded. Validation errors (no
--    consent, malformed email/source) still raise, as they reveal
--    nothing about whether an address exists.
--    NOTE for the request-confirmation Edge Function (not in this repo,
--    must be checked in the Supabase dashboard): it must also answer
--    generically (e.g. {"ok": true}) for new/pending/confirmed/unknown
--    addresses, send mail only to pending addresses, and rate-limit per
--    address + per IP. If it still returns sent=true/false, a prober
--    watching network responses could infer state even though the page
--    no longer displays it.
drop function if exists public.subscribe_to_newsletter(text, text, boolean);
create function public.subscribe_to_newsletter(
  p_email text, p_source text default 'website', p_consent boolean default false
) returns table (ok boolean, status text)
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_source text := lower(btrim(coalesce(p_source, 'website')));
begin
  if p_consent is not true then raise exception 'newsletter consent is required'; end if;
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' or char_length(v_email) > 320 then
    raise exception 'invalid email';
  end if;
  if v_source !~ '^[a-z0-9_-]{1,80}$' then raise exception 'invalid source'; end if;

  insert into public.newsletter_subscribers
    (email, subscribed_at, is_active, source, consent_at, consent_version, unsubscribed_at, status)
  values (v_email, now(), false, v_source, now(), '2026-12-resources-offers', null, 'pending')
  on conflict (email) do update set
    source = excluded.source,
    consent_at = excluded.consent_at,
    consent_version = excluded.consent_version,
    unsubscribed_at = null,
    status = case when public.newsletter_subscribers.status = 'confirmed'
                   and public.newsletter_subscribers.is_active then 'confirmed' else 'pending' end,
    is_active = (public.newsletter_subscribers.status = 'confirmed'
                 and public.newsletter_subscribers.is_active);

  -- Same response for every accepted request: no email, no is_active,
  -- no confirmed/pending distinction.
  return query select true, 'received'::text;
end; $$;
revoke all on function public.subscribe_to_newsletter(text, text, boolean) from public;
grant execute on function public.subscribe_to_newsletter(text, text, boolean) to anon, authenticated;

-- 2) Account creation is NOT newsletter consent.
--    Before: handle_new_user() inserted is_newsletter_subscriber=true for
--    every new auth user (and forced it back to true on conflict), so
--    merely creating an account marked the person as a newsletter
--    subscriber without the newsletter consent + double opt-in.
--    After: new profiles start false, and the trigger never overwrites
--    the flag on conflict, so a genuinely confirmed subscriber keeps
--    true and everyone else stays false.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (
    user_id,
    email,
    full_name,
    is_newsletter_subscriber
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    false
  )
  on conflict (user_id) do update
  set email = excluded.email,
      full_name = excluded.full_name,
      updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- 3) Reconcile profiles the old trigger wrongly marked: a profile counts
--    as a newsletter subscriber only if that address is an active
--    (confirmed) row in newsletter_subscribers. Profiles with no such
--    row go back to false; real subscribers are untouched.
update public.user_profiles p
set is_newsletter_subscriber = false,
    updated_at = now()
where p.is_newsletter_subscriber
  and not exists (
    select 1
    from public.newsletter_subscribers s
    where lower(s.email) = lower(p.email)
      and s.is_active
  );
