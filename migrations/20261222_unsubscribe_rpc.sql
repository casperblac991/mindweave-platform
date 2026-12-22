-- Run once in Supabase SQL Editor (project mtirzcuntupkuavmjtcv).
create or replace function public.unsubscribe_from_newsletter(p_email text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_email text := lower(btrim(coalesce(p_email,'')));
begin
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'invalid email';
  end if;
  update public.newsletter_subscribers
     set is_active = false, unsubscribed_at = now()
   where email = v_email;
  return true; -- same answer whether or not the email existed (no enumeration)
end; $$;
grant execute on function public.unsubscribe_from_newsletter(text) to anon, authenticated;
