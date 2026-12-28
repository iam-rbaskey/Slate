import type { CustomTemplate, DocumentKind } from '@/types/document';

import { createClient } from './supabase/server';

interface TemplateRow {
  id: string;
  title: string;
  content: string;
  kind: DocumentKind;
  created_at: string;
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === '42P01' || error.code === 'PGRST205' || /does not exist|schema cache/i.test(error.message ?? '');
}

function mapRow(row: TemplateRow): CustomTemplate {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    kind: row.kind ?? 'doc',
    createdAt: Date.parse(row.created_at),
  };
}

export async function listCustomTemplates(): Promise<CustomTemplate[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('custom_templates')
    .select('id, title, content, kind, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingTableError(error)) return [];
    throw new Error(`Failed to list custom templates: ${error.message}`);
  }

  return ((data ?? []) as TemplateRow[]).map(mapRow);
}

export async function createCustomTemplate(input: { title: string; content: string; kind?: DocumentKind }): Promise<CustomTemplate> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('custom_templates')
    .insert({
      title: input.title.trim() || 'Untitled Template',
      content: input.content,
      kind: input.kind ?? 'doc',
    })
    .select('id, title, content, kind, created_at')
    .single();

  if (error || !data) {
    if (isMissingTableError(error)) {
      throw new Error('Custom templates table is not pushed to Supabase yet. Approve the workspace migration to enable saving templates.');
    }
    throw new Error(`Failed to save template: ${error?.message ?? 'Unknown error'}`);
  }

  return mapRow(data as TemplateRow);
}

export async function deleteCustomTemplate(id: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('custom_templates').delete().eq('id', id).select('id').maybeSingle();
  if (error) {
    if (isMissingTableError(error)) return false;
    throw new Error(`Failed to delete template: ${error.message}`);
  }
  return Boolean(data);
}
