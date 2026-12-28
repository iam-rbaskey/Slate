'use client';

const DB_NAME = 'slate-offline';
const DB_VERSION = 1;
const STORE_NAME = 'pending_patches';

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
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'documentId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open offline DB'));
  });
}

export async function saveOfflinePatch(documentId: string, patch: OfflinePatchRecord['patch']): Promise<void> {
  try {
    const db = await openDb();
    const existing = await getOfflinePatch(documentId);
    const merged: OfflinePatchRecord = {
      documentId,
      patch: { ...(existing?.patch ?? {}), ...patch },
      updatedAt: Date.now(),
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(merged);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Offline save failed'));
    });
    db.close();
  } catch {
    // Graceful no-op in restricted browsing contexts.
  }
}

export async function getOfflinePatch(documentId: string): Promise<OfflinePatchRecord | null> {
  try {
    const db = await openDb();
    const record = await new Promise<OfflinePatchRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(documentId);
      req.onsuccess = () => resolve((req.result as OfflinePatchRecord | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error('Offline read failed'));
    });
    db.close();
    return record;
  } catch {
    return null;
  }
}

export async function clearOfflinePatch(documentId: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(documentId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Offline delete failed'));
    });
    db.close();
  } catch {
    // Ignore cleanup errors.
  }
}
