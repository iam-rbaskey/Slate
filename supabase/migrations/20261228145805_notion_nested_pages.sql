-- Additive migration for Notion-style nested sub-pages (parent_id self-reference).
alter table public.documents
  add column if not exists parent_id uuid references public.documents(id) on delete set null;

create index if not exists documents_parent_id_idx
  on public.documents (parent_id)
  where parent_id is not null and deleted_at is null;
