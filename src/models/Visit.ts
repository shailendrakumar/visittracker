export type VisitOutcome =
  | 'Successful'
  | 'Shop Closed'
  | 'Follow-up Required'
  | 'Not Interested';

export type SyncStatus = 'Synced' | 'Pending' | 'Failed';

export interface Visit {
  id: string;
  shopName: string;
  outcome: VisitOutcome;
  notes: string;
  createdAt: string; // ISO 8601 timestamp
  syncStatus: SyncStatus;
  retryCount: number;
  lastSyncAttempt: string | null;
}

export interface NewVisitInput {
  shopName: string;
  outcome: VisitOutcome;
  notes: string;
}

export const VISIT_OUTCOMES: readonly VisitOutcome[] = [
  'Successful',
  'Shop Closed',
  'Follow-up Required',
  'Not Interested',
];

export const SYNC_STATUS_LABELS: Record<SyncStatus, string> = {
  Synced: 'Synced',
  Pending: 'Pending',
  Failed: 'Failed',
};

export const SYNC_STATUS_COLORS: Record<SyncStatus, string> = {
  Synced: '#10B981', // green
  Pending: '#F59E0B', // orange
  Failed: '#EF4444', // red
};

export function generateVisitId(): string {
  return `visit_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function isToday(isoTimestamp: string): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return isoTimestamp.slice(0, 10) === today;
}

export function formatVisitTime(isoTimestamp: string): string {
  return new Date(isoTimestamp).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}
