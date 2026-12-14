-- The cook's link lasts a day (specs/305): a cook who opens it after work
-- still connects. It still works once. msg_link_make moves to 24 hours,
-- which carries to invites (0005); auth_link_make (0004) sets its sign-in
-- links back to ten minutes, as a phone polls them right away. The account
-- a chat's setup makes comes from auth_telegram_session (0010), in place.

create or replace function msg_link_make(p_secret text, p_address_hash text, p_now timestamptz)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  today date := (p_now at time zone 'UTC')::date;
  asked int;
  new_code text;
  new_token text;
begin
  perform msg_check(p_secret);
  insert into link_requests (address_hash, day, n) values (p_address_hash, today, 1)
  on conflict (address_hash, day) do update set n = link_requests.n + 1
  returning n into asked;
  if asked > 10 then
    return jsonb_build_object('ok', false, 'reason', 'limit');
  end if;
  new_token := encode(gen_random_bytes(32), 'hex');
  loop
    new_code := msg_link_code();
    exit when not exists (select 1 from links where code = new_code);
  end loop;
  insert into links (code, token_hash, created_at, expires_at)
  values (new_code, encode(digest(new_token, 'sha256'), 'hex'), p_now,
          p_now + interval '24 hours');
  return jsonb_build_object(
    'ok', true, 'code', new_code, 'token', new_token,
    'expiresAt', msg_iso(p_now + interval '24 hours')
  );
end $$;

create or replace function auth_link_make(p_secret text, p_address_hash text, p_now timestamptz)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  made jsonb;
begin
  made := msg_link_make(p_secret, p_address_hash, p_now);
  if (made->>'ok')::boolean then
    update links set purpose = 'sign-in',
      expires_at = p_now + interval '10 minutes'
      where code = made->>'code';
    made := made || jsonb_build_object(
      'expiresAt', msg_iso(p_now + interval '10 minutes')
    );
  end if;
  return made;
end $$;
