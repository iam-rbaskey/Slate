-- Option B human-readable URLs: add short random public_id to public.documents
-- so URLs look like `/documents/project-proposal-k9Xp2mQ7aL` instead of raw DB UUIDs.
-- Internal `id` (uuid) stays untouched as the primary key and foreign key target.

alter table public.documents
  add column if not exists public_id text;

update public.documents
set public_id = substr(
  translate(encode(sha256(convert_to(gen_random_uuid()::text, 'UTF8')), 'base64'), '+/=', 'xyz'),
  1,
  10
)
where public_id is null;

alter table public.documents
  alter column public_id set default substr(
    translate(encode(sha256(convert_to(gen_random_uuid()::text, 'UTF8')), 'base64'), '+/=', 'xyz'),
    1,
    10
  ),
  alter column public_id set not null;

create unique index if not exists documents_public_id_key
  on public.documents (public_id);

alter table public.documents
  add constraint documents_public_id_format_check
    check (public_id ~ '^[A-Za-z0-9]{8,16}$');
