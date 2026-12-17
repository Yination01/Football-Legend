-- Optional short codes. Apply only after backing up the existing database and reviewing this migration.
-- This migration never changes the career save table. Edge function authenticates callers and is the
-- only role allowed to execute the RPC. Six digits are a convenience, not backup authentication.
create table if not exists public.fl_short_codes (
  kind text not null check (kind in ('friend', 'backup')),
  code text not null check (code ~ '^[0-9]{6}$'),
  owner_uid uuid not null,
  payload text,
  expires_at timestamptz not null,
  primary key (kind, code)
);
create index if not exists fl_short_codes_expiry on public.fl_short_codes (expires_at);
create table if not exists public.fl_short_code_limits (
  uid uuid not null,
  operation text not null,
  minute_bucket bigint not null,
  attempts integer not null,
  primary key (uid, operation, minute_bucket)
);
alter table public.fl_short_codes enable row level security;
alter table public.fl_short_code_limits enable row level security;
revoke all on public.fl_short_codes, public.fl_short_code_limits from public, anon, authenticated;

create or replace function public.fl_short_code(p_uid uuid, p_action text, p_kind text, p_code text, p_payload text default null)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare n integer; found_row public.fl_short_codes%rowtype; bucket bigint;
begin
  if p_uid is null or p_action not in ('create','resolve') or p_kind not in ('friend','backup') or
     p_code is null or p_code !~ '^[0-9]{6}$' then
    return jsonb_build_object('error','invalid');
  end if;
  if p_action = 'create' and ((p_kind = 'friend' and (p_payload is null or length(p_payload) > 4096 or p_payload !~ '^[A-Za-z0-9+/]+$')) or
      (p_kind = 'backup' and p_payload is not null)) then
    return jsonb_build_object('error','invalid');
  end if;
  bucket := floor(extract(epoch from now()) / 60)::bigint;
  delete from public.fl_short_code_limits where uid = p_uid and minute_bucket < bucket - 2;
  insert into public.fl_short_code_limits(uid, operation, minute_bucket, attempts)
    values (p_uid, p_action, bucket, 1)
    on conflict (uid, operation, minute_bucket) do update set attempts = fl_short_code_limits.attempts + 1
    returning attempts into n;
  if n > (case when p_action = 'resolve' then 5 else 20 end) then
    return jsonb_build_object('error','rate_limited');
  end if;
  if p_action = 'create' then
    if p_kind = 'backup' and not exists (select 1 from public.saves where uid = p_uid and (bal_save is not null or ml_save is not null)) then
      return jsonb_build_object('error','no_backup');
    end if;
    delete from public.fl_short_codes where expires_at < now() - interval '1 day';
    delete from public.fl_short_codes where kind = p_kind and code = p_code and expires_at <= now();
    insert into public.fl_short_codes(kind,code,owner_uid,payload,expires_at)
      values (p_kind,p_code,p_uid,p_payload,now() + interval '30 minutes')
      on conflict (kind,code) do nothing;
    if not found then return jsonb_build_object('error','collision'); end if;
    return jsonb_build_object('ok',true,'expiresInSeconds',1800);
  end if;
  select * into found_row from public.fl_short_codes
    where kind = p_kind and code = p_code and expires_at > now()
      and (p_kind = 'friend' or owner_uid = p_uid);
  if not found then return jsonb_build_object('error','not_found'); end if;
  if p_kind = 'friend' then return jsonb_build_object('ok',true,'payload',found_row.payload); end if;
  return jsonb_build_object('ok',true);
end;
$$;
revoke all on function public.fl_short_code(uuid,text,text,text,text) from public, anon, authenticated;
grant execute on function public.fl_short_code(uuid,text,text,text,text) to service_role;
