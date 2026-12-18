import { databaseService } from '../services/DatabaseService';
import { Visit, NewVisitInput } from '../models/Visit';

/**
 * Visit data access layer. The repository is the only place screens and
 * services go to read or write visits, keeping UI free of database logic.
 */
export class VisitRepository {
  private ensureOpen(): void {
    databaseService.open();
  }

  saveVisit(input: NewVisitInput): Visit {
    this.ensureOpen();
    const now = new Date().toISOString();
    const visit: Visit = {
      id: `visit_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
      shopName: input.shopName,
      outcome: input.outcome,
      notes: input.notes ?? '',
      createdAt: now,
      syncStatus: 'Pending',
      retryCount: 0,
      lastSyncAttempt: null,
    };
    databaseService.createVisit(visit);
    return visit;
  }

  getVisitById(id: string): Visit | null {
    this.ensureOpen();
    return databaseService.getVisitById(id);
  }

  getTodayVisits(): Visit[] {
    this.ensureOpen();
    return databaseService.getTodayVisits();
  }

  getAllVisits(): Visit[] {
    this.ensureOpen();
    return databaseService.getAllVisits();
  }

  getVisitsNeedingSync(): Visit[] {
    this.ensureOpen();
    return databaseService.getVisitsBySyncStatus(['Pending', 'Failed']);
  }

  updateSyncStatus(
    id: string,
    syncStatus: 'Synced' | 'Failed',
    retryCount: number,
    lastSyncAttempt: string | null
  ): void {
    this.ensureOpen();
    databaseService.updateVisit(id, { syncStatus, retryCount, lastSyncAttempt });
  }

  /** Test helper: remove all visits. */
  clearAllVisits(): void {
    this.ensureOpen();
    databaseService.clearAllVisits();
  }
}

export const visitRepository = new VisitRepository();
