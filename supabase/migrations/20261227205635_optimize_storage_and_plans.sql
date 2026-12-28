-- Step 2: Optimize storage usage (delta-ready version history + 5 MB image cap)
-- and add Free/Paid plan & document expiration support.
--
-- IMPORTANT: Destructive changes below drop unused columns `json_snapshot` and
-- `plain_text` from `public.document_versions`. Existing version rows keep their
-- full HTML `content` and are marked `is_snapshot = true`.

-- 1. Free-plan document expiration on public.documents
-- Add nullable first so existing rows are backfilled from created_at (not migration time),
-- then apply the 30-day default for future Free-plan inserts. Paid-plan docs pass NULL.
alter table public.documents
  add column if not exists expires_at timestamptz;

update public.documents
set expires_at = created_at + interval '30 days'
where expires_at is null;

alter table public.documents
  alter column expires_at set default (now() + interval '30 days');

-- Partial index keeps expiry sweeps fast without indexing Paid-plan documents (NULL).
create index if not exists documents_expires_at_idx
  on public.documents (expires_at)
  where expires_at is not null;

-- 2. Delta-ready & leaner public.document_versions
alter table public.document_versions
  drop column if exists json_snapshot,
  drop column if exists plain_text;

alter table public.document_versions
  add column if not exists is_snapshot boolean not null default true,
  add column if not exists patch text,
  add column if not exists is_pinned boolean not null default false,
  add column if not exists left_margin integer,
  add column if not exists right_margin integer;

alter table public.document_versions
  add constraint document_versions_left_margin_check
    check (left_margin is null or (left_margin >= 0 and left_margin <= 716)),
  add constraint document_versions_right_margin_check
    check (right_margin is null or (right_margin >= 0 and right_margin <= 716)),
  add constraint document_versions_margins_fit
    check (left_margin is null or right_margin is null or left_margin + right_margin <= 716);

-- 3. User plans table (Free: 10 docs/month + 30-day expiry; Paid: unlimited)
create table if not exists public.user_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'paid')),
  docs_created_in_period integer not null default 0 check (docs_created_in_period >= 0),
  period_start timestamptz not null default now(),
  period_end timestamptz not null default (now() + interval '30 days'),
  renewal_at timestamptz,
  grace_until timestamptz,
  updated_at timestamptz not null default now()
);

create or replace function public.set_user_plans_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger user_plans_set_updated_at
  before update on public.user_plans
  for each row
  execute function public.set_user_plans_updated_at();

alter table public.user_plans enable row level security;

create policy "Users can view own plan"
  on public.user_plans for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Read-only for signed-in users; plan changes and counters are updated server-side only.
revoke all on table public.user_plans from anon, authenticated;
grant select on table public.user_plans to authenticated;

-- 4. Align Storage bucket limit with the 5 MB API upload cap
update storage.buckets
set file_size_limit = 5242880
where id = 'document-images';

-- 5. Cleanup function for expired documents (callable only by server/scheduler, not clients)
create or replace function public.delete_expired_documents()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted_count integer;
begin
  delete from public.documents
  where expires_at is not null
    and expires_at <= now();

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

revoke execute on function public.delete_expired_documents() from public, anon, authenticated;
grant execute on function public.delete_expired_documents() to service_role;
