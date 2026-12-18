import { visitRepository } from '../repositories/VisitRepository';
import { mockApiService } from './MockApiService';
import { Visit, SyncStatus } from '../models/Visit';

export interface SyncOutcome {
  synced: number;
  failed: number;
  error?: string;
}

/**
 * Orchestrates synchronization of locally stored visits with the mock API.
 *
 * Guarantees:
 *  - Visits are saved locally first; sync never gates saving.
 *  - Each visit is synced at most once at a time (in-flight guard).
 *  - Only one syncAllVisits run happens at a time (syncing lock).
 *  - Locally stored visits are never deleted after synchronization.
 */
export class SyncService {
  private syncing = false;
  private inFlight = new Set<string>(); // visit IDs currently being synced

  async syncAllVisits(): Promise<SyncOutcome> {
    if (this.syncing) {
      return { synced: 0, failed: 0, error: 'A sync is already in progress' };
    }

    this.syncing = true;
    try {
      const visits = visitRepository.getVisitsNeedingSync();
      let synced = 0;
      let failed = 0;

      // Sequential per-visit sync keeps retry counts and statuses deterministic.
      for (const visit of visits) {
        const succeeded = await this.syncVisit(visit);
        if (succeeded) synced += 1;
        else failed += 1;
      }

      return { synced, failed };
    } finally {
      this.syncing = false;
    }
  }

  /** Sync a single visit on demand (manual retry). */
  async syncVisitById(visitId: string): Promise<{ success: boolean; error?: string }> {
    const visit = visitRepository.getVisitById(visitId);
    if (!visit) {
      return { success: false, error: 'Visit not found' };
    }
    if (visit.syncStatus === 'Synced') {
      return { success: true };
    }
    const succeeded = await this.syncVisit(visit);
    return { success: succeeded, error: succeeded ? undefined : 'Sync failed' };
  }

  isSyncing(): boolean {
    return this.syncing;
  }

  private async syncVisit(visit: Visit): Promise<boolean> {
    if (this.inFlight.has(visit.id)) return false;
    this.inFlight.add(visit.id);

    try {
      const now = new Date().toISOString();
      const result = await mockApiService.syncVisit(visit);

      if (result.success) {
        visitRepository.updateSyncStatus(visit.id, 'Synced', visit.retryCount, now);
        return true;
      }

      // Failure: mark Failed, increment retry count, keep the visit locally.
      const nextRetryCount = (visit.retryCount ?? 0) + 1;
      visitRepository.updateSyncStatus(visit.id, 'Failed', nextRetryCount, now);
      return false;
    } finally {
      this.inFlight.delete(visit.id);
    }
  }
}

export const syncService = new SyncService();
