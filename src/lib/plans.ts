export const FREE_PLAN_MONTHLY_LIMIT = 10;
export const FREE_PLAN_EXPIRY_DAYS = 30;
export const MAX_DOCUMENT_HTML_BYTES = 1024 * 1024; // 1 MB
export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const AUTO_VERSION_IDLE_MS = 120_000; // 2 minutes
export const VERSION_COALESCE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
export const VERSION_SNAPSHOT_INTERVAL = 10; // Full snapshot every 10th version
export const MAX_VERSIONS_PER_DOCUMENT = 50;

export interface ExpiryInfo {
  daysLeft: number;
  label: string;
  tone: 'neutral' | 'warning' | 'urgent' | 'expired';
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Computes remaining lifetime for a document.
 * Passing `expiresAt = null` indicates a Paid-plan document that never expires.
 */
export function getExpiryInfo(createdAt: number, expiresAt?: number | null): ExpiryInfo | null {
  if (expiresAt === null) return null;

  const target = expiresAt ?? createdAt + FREE_PLAN_EXPIRY_DAYS * MS_PER_DAY;
  const remainingMs = target - Date.now();

  if (remainingMs <= 0) {
    return { daysLeft: 0, label: 'Expired', tone: 'expired' };
  }

  const daysLeft = Math.ceil(remainingMs / MS_PER_DAY);

  if (daysLeft <= 1) {
    return { daysLeft: 1, label: 'Expires today', tone: 'urgent' };
  }
  if (daysLeft <= 3) {
    return { daysLeft, label: `${daysLeft}d left`, tone: 'urgent' };
  }
  if (daysLeft <= 7) {
    return { daysLeft, label: `${daysLeft}d left`, tone: 'warning' };
  }

  return { daysLeft, label: `${daysLeft}d left`, tone: 'neutral' };
}
