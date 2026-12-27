-- Drop temporary connection-check table.
drop table if exists public.todos;

-- Core documents table (owner_id is nullable until Phase 2 Auth & RLS tightening).
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  title text not null default 'Untitled Document',
  content text not null default '',
  left_margin integer not null default 56 check (left_margin >= 0 and left_margin <= 716),
  right_margin integer not null default 56 check (right_margin >= 0 and right_margin <= 716),
  kind text not null default 'doc' check (kind in ('doc', 'markdown', 'json', 'code')),
  language text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint documents_margins_fit check (left_margin + right_margin <= 716)
);

create index documents_updated_at_idx on public.documents (updated_at desc);
create index documents_owner_id_idx on public.documents (owner_id);

-- Version history table (GitHub-style commits per document).
create table public.document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  parent_id uuid references public.document_versions(id) on delete set null,
  version_number integer not null check (version_number >= 1),
  message text not null default 'Initial version',
  title text not null,
  content text not null default '',
  plain_text text not null default '',
  json_snapshot text not null default '',
  additions integer not null default 0 check (additions >= 0),
  deletions integer not null default 0 check (deletions >= 0),
  created_at timestamptz not null default now(),
  constraint document_versions_doc_version_unique unique (document_id, version_number)
);

create index document_versions_parent_id_idx on public.document_versions (parent_id);

-- Keep updated_at current on row updates (SECURITY INVOKER, pinned search_path).
create or replace function public.set_documents_updated_at()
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

create trigger documents_set_updated_at
  before update on public.documents
  for each row
  execute function public.set_documents_updated_at();

-- Enable RLS on exposed tables.
alter table public.documents enable row level security;
alter table public.document_versions enable row level security;

-- Phase 1 single-workspace access policies (to be tightened to owner_id = (select auth.uid()) in Phase 2 Auth & Security).
create policy "Phase 1 select documents"
  on public.documents for select
  to anon, authenticated
  using (true);

create policy "Phase 1 insert documents"
  on public.documents for insert
  to anon, authenticated
  with check (true);

create policy "Phase 1 update documents"
  on public.documents for update
  to anon, authenticated
  using (true)
  with check (true);

create policy "Phase 1 delete documents"
  on public.documents for delete
  to anon, authenticated
  using (true);

create policy "Phase 1 select document_versions"
  on public.document_versions for select
  to anon, authenticated
  using (true);

create policy "Phase 1 insert document_versions"
  on public.document_versions for insert
  to anon, authenticated
  with check (true);

create policy "Phase 1 update document_versions"
  on public.document_versions for update
  to anon, authenticated
  using (true)
  with check (true);

create policy "Phase 1 delete document_versions"
  on public.document_versions for delete
  to anon, authenticated
  using (true);

grant select, insert, update, delete on table public.documents to anon, authenticated;
grant select, insert, update, delete on table public.document_versions to anon, authenticated;

-- Public storage bucket for uploaded document images (raster types only, 10 MB limit).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'document-images',
  'document-images',
  true,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

-- Phase 1 single-workspace storage policies for document-images (to be scoped to owner folder in Phase 2).
create policy "Phase 1 read document-images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'document-images');

create policy "Phase 1 upload document-images"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'document-images');

create policy "Phase 1 update document-images"
  on storage.objects for update
  to anon, authenticated
  using (bucket_id = 'document-images')
  with check (bucket_id = 'document-images');

create policy "Phase 1 delete document-images"
  on storage.objects for delete
  to anon, authenticated
  using (bucket_id = 'document-images');
