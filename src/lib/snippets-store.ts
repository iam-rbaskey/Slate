'use client';

export interface ContentSnippet {
  id: string;
  title: string;
  html: string;
}

const STORAGE_KEY = 'slate:snippets';

export const DEFAULT_SNIPPETS: ContentSnippet[] = [
  {
    id: 'meeting-notes',
    title: 'Meeting Notes Header',
    html: '<h2>Meeting Notes</h2><p><strong>Date:</strong> Today &nbsp;|&nbsp; <strong>Attendees:</strong> </p><h3>Agenda</h3><ul><li><p>Topic 1</p></li></ul><h3>Action Items</h3><ul data-type="taskList"><li data-checked="false"><label><input type="checkbox"></label><div><p>Follow-up task</p></div></li></ul>',
  },
  {
    id: 'signature',
    title: 'Studio Sign-Off',
    html: '<hr /><p>Best regards,<br /><strong>BASKEYS Studio Team</strong></p>',
  },
  {
    id: 'disclaimer',
    title: 'Confidential Notice',
    html: '<div data-type="callout-block" data-tone="warning" data-icon="⚠️"><div class="notion-callout-body"><p><strong>Confidential:</strong> Do not distribute outside the project team without approval.</p></div></div>',
  },
];

export function loadSnippets(): ContentSnippet[] {
  if (typeof window === 'undefined') return DEFAULT_SNIPPETS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SNIPPETS;
    const parsed = JSON.parse(raw) as ContentSnippet[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_SNIPPETS;
  } catch {
    return DEFAULT_SNIPPETS;
  }
}

export function saveSnippets(snippets: ContentSnippet[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snippets));
  } catch {
    // Ignore storage quota errors.
  }
}
