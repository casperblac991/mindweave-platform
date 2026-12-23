-- Run once in Supabase SQL Editor. Token-based unsubscribe (replaces email-only RPC).
create extension if not exists pgcrypto;
alter table public.newsletter_subscribers
  add column if not exists unsubscribe_token_hash text,
  add column if not exists unsubscribe_token_created_at timestamptz;

-- Server/sender only: returns plaintext token once, stores only its SHA-256 hash.
-- Embed in email as https://mindweave.store/unsubscribe?token=<token>
create or replace function public.issue_unsubscribe_token(p_email text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare v_token text := encode(gen_random_bytes(32), 'hex');
begin
  update public.newsletter_subscribers
     set unsubscribe_token_hash = encode(digest(v_token, 'sha256'), 'hex'),
         unsubscribe_token_created_at = now()
   where email = lower(btrim(coalesce(p_email,''))) and is_active;
  if not found then return null; end if;
  return v_token;
end; $$;
revoke all on function public.issue_unsubscribe_token(text) from public, anon, authenticated;
grant execute on function public.issue_unsubscribe_token(text) to service_role;

-- Public: token proves mailbox ownership. One-time: hash cleared on use.
create or replace function public.unsubscribe_with_token(p_token text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if p_token is null or char_length(p_token) < 32 then return false; end if;
  update public.newsletter_subscribers
     set is_active = false, unsubscribed_at = now(), unsubscribe_token_hash = null
   where unsubscribe_token_hash = encode(digest(p_token, 'sha256'), 'hex');
  return found;
end; $$;
grant execute on function public.unsubscribe_with_token(text) to anon, authenticated;

-- Remove the email-only path: knowing an address must not unsubscribe its owner.
revoke all on function public.unsubscribe_from_newsletter(text) from public, anon, authenticated;
drop function if exists public.unsubscribe_from_newsletter(text);
