-- Run once in Supabase SQL Editor (project mtirzcuntupkuavmjtcv).
-- Consent wording unified 2026-12-24: every signup form + privacy page now
-- say "MindWeave resources and offers" (موارد وعروض). Bump consent_version
-- so new signups record the exact wording they agreed to. Behaviour is
-- otherwise identical to 20261223_fix_subscribe_ambiguous.sql:
-- subscribe -> pending + is_active=false until double opt-in confirmation.
drop function if exists public.subscribe_to_newsletter(text,text,boolean);
create function public.subscribe_to_newsletter(
  p_email text, p_source text default 'website', p_consent boolean default false
) returns table (email text, is_active boolean, status text)
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
declare
  v_email text := lower(btrim(coalesce(p_email,'')));
  v_source text := lower(btrim(coalesce(p_source,'website')));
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
  return query select s.email::text, s.is_active, s.status
                 from public.newsletter_subscribers s where s.email = v_email;
end; $$;
grant execute on function public.subscribe_to_newsletter(text,text,boolean) to anon, authenticated;
