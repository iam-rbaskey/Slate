'use client';

import type { LocalDocument } from '@/types/document';

const DB_NAME = 'slate-offline';
const DB_VERSION = 2;
const PATCH_STORE = 'pending_patches';
const DOC_STORE = 'cached_docs';

export interface OfflinePatchRecord {
  documentId: string;
  patch: {
    title?: string;
    content?: string;
    leftMargin?: number;
    rightMargin?: number;
    pageSettings?: Record<string, unknown>;
  };
  updatedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PATCH_STORE)) {
        db.createObjectStore(PATCH_STORE, { keyPath: 'documentId' });
      }
      if (!db.objectStoreNames.contains(DOC_STORE)) {
        db.createObjectStore(DOC_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open offline DB'));
  });
}

export async function cacheDocumentSnapshot(doc: LocalDocument): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(DOC_STORE, 'readwrite');
      tx.objectStore(DOC_STORE).put(doc);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Snapshot cache failed'));
    });
    db.close();
  } catch {
    // Graceful no-op in restricted browsing contexts.
  }
}

export async function getCachedDocumentSnapshot(documentId: string): Promise<LocalDocument | null> {
  try {
    const db = await openDb();
    const record = await new Promise<LocalDocument | null>((resolve, reject) => {
      const tx = db.transaction(DOC_STORE, 'readonly');
      const req = tx.objectStore(DOC_STORE).get(documentId);
      req.onsuccess = () => resolve((req.result as LocalDocument | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error('Snapshot read failed'));
    });
    db.close();
    return record;
  } catch {
    return null;
  }
}

export async function saveOfflinePatch(documentId: string, patch: OfflinePatchRecord['patch']): Promise<void> {
  try {
    const db = await openDb();
    const existing = await new Promise<OfflinePatchRecord | null>((resolve) => {
      const tx = db.transaction(PATCH_STORE, 'readonly');
      const req = tx.objectStore(PATCH_STORE).get(documentId);
      req.onsuccess = () => resolve((req.result as OfflinePatchRecord | undefined) ?? null);
      req.onerror = () => resolve(null);
    });

    const merged: OfflinePatchRecord = {
      documentId,
      patch: { ...(existing?.patch ?? {}), ...patch },
      updatedAt: Date.now(),
    };

    const cached = await new Promise<LocalDocument | null>((resolve) => {
      const tx = db.transaction(DOC_STORE, 'readonly');
      const req = tx.objectStore(DOC_STORE).get(documentId);
      req.onsuccess = () => resolve((req.result as LocalDocument | undefined) ?? null);
      req.onerror = () => resolve(null);
    });

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([PATCH_STORE, DOC_STORE], 'readwrite');
      tx.objectStore(PATCH_STORE).put(merged);
      if (cached) {
        tx.objectStore(DOC_STORE).put({
          ...cached,
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.content !== undefined ? { content: patch.content } : {}),
          ...(patch.leftMargin !== undefined ? { leftMargin: patch.leftMargin } : {}),
          ...(patch.rightMargin !== undefined ? { rightMargin: patch.rightMargin } : {}),
          updatedAt: merged.updatedAt,
        });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Offline save failed'));
    });
    db.close();

    // Synchronous mirror fallback for immediate tab crashes while offline.
    try {
      window.localStorage.setItem(`slate:offline:${documentId}`, JSON.stringify(merged));
    } catch {
      // Ignore quota errors.
    }
  } catch {
    // Graceful no-op in restricted browsing contexts.
  }
}

export async function getOfflinePatch(documentId: string): Promise<OfflinePatchRecord | null> {
  try {
    const db = await openDb();
    const record = await new Promise<OfflinePatchRecord | null>((resolve, reject) => {
      const tx = db.transaction(PATCH_STORE, 'readonly');
      const req = tx.objectStore(PATCH_STORE).get(documentId);
      req.onsuccess = () => resolve((req.result as OfflinePatchRecord | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error('Offline read failed'));
    });
    db.close();
    if (record) return record;
  } catch {
    // Fall through to localStorage mirror.
  }

  try {
    const raw = window.localStorage.getItem(`slate:offline:${documentId}`);
    if (raw) return JSON.parse(raw) as OfflinePatchRecord;
  } catch {
    // Ignore parse errors.
  }
  return null;
}

export async function clearOfflinePatch(documentId: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PATCH_STORE, 'readwrite');
      tx.objectStore(PATCH_STORE).delete(documentId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Offline delete failed'));
    });
    db.close();
  } catch {
    // Ignore cleanup errors.
  }
  try {
    window.localStorage.removeItem(`slate:offline:${documentId}`);
  } catch {
    // Ignore storage errors.
  }
}
