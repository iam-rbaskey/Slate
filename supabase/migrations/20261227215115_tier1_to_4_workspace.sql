-- Tiers 1-4 Workspace Persistence (page setup, folders, stars, trash, version labels, custom templates).
-- Additive and non-destructive.

-- 1. Extend public.documents with cloud page settings, folder, star, and soft-delete trash support.
alter table public.documents
  add column if not exists page_settings jsonb not null default '{}'::jsonb,
  add column if not exists folder text,
  add column if not exists is_starred boolean not null default false,
  add column if not exists deleted_at timestamptz;

create index if not exists documents_deleted_at_idx
  on public.documents (deleted_at)
  where deleted_at is not null;

create index if not exists documents_folder_idx
  on public.documents (folder)
  where folder is not null and deleted_at is null;

create index if not exists documents_starred_idx
  on public.documents (is_starred)
  where is_starred = true and deleted_at is null;

-- 2. Human-friendly version label on public.document_versions (is_pinned already exists).
alter table public.document_versions
  add column if not exists label text;

-- 3. User-saved custom templates table.
create table if not exists public.custom_templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  title text not null,
  content text not null default '',
  kind text not null default 'doc' check (kind in ('doc', 'markdown', 'json', 'code')),
  created_at timestamptz not null default now()
);

create index if not exists custom_templates_owner_id_idx on public.custom_templates (owner_id);
create index if not exists custom_templates_created_at_idx on public.custom_templates (created_at desc);

alter table public.custom_templates enable row level security;

-- Phase 1 single-workspace access policies (to be tightened to owner_id = (select auth.uid()) in Phase 2 Auth & Security).
create policy "Phase 1 select custom_templates"
  on public.custom_templates for select
  to anon, authenticated
  using (true);

create policy "Phase 1 insert custom_templates"
  on public.custom_templates for insert
  to anon, authenticated
  with check (true);

create policy "Phase 1 update custom_templates"
  on public.custom_templates for update
  to anon, authenticated
  using (true)
  with check (true);

create policy "Phase 1 delete custom_templates"
  on public.custom_templates for delete
  to anon, authenticated
  using (true);

grant select, insert, update, delete on table public.custom_templates to anon, authenticated;
