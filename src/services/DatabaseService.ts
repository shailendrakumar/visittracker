import * as SQLite from 'expo-sqlite';
import type { SQLiteBindValue } from 'expo-sqlite';
import {
  Visit,
  NewVisitInput,
  SyncStatus,
  VisitOutcome,
} from '../models/Visit';

const DATABASE_NAME = 'VisitTracker.db';

type VisitRow = {
  id: string;
  shop_name: string;
  outcome: string;
  notes: string;
  created_at: string;
  sync_status: string;
  retry_count: number;
  last_sync_attempt: string | null;
};

type VisitUpdate = Partial<{
  shopName: string;
  outcome: VisitOutcome;
  notes: string;
  syncStatus: SyncStatus;
  retryCount: number;
  lastSyncAttempt: string | null;
}>;

function mapRowToVisit(row: VisitRow): Visit {
  return {
    id: row.id,
    shopName: row.shop_name,
    outcome: row.outcome as VisitOutcome,
    notes: row.notes,
    createdAt: row.created_at,
    syncStatus: row.sync_status as SyncStatus,
    retryCount: row.retry_count,
    lastSyncAttempt: row.last_sync_attempt,
  };
}

/**
 * Thin wrapper around Expo SQLite. Single source of truth for visit persistence.
 * All methods are synchronous (blocking) for simplicity and to guarantee that
 * visits are written to disk immediately, even offline.
 */
export class DatabaseService {
  private db: SQLite.SQLiteDatabase | null = null;

  isOpen(): boolean {
    return this.db !== null;
  }

  open(): SQLite.SQLiteDatabase {
    if (this.db) return this.db;
    this.db = SQLite.openDatabaseSync(DATABASE_NAME);
    this.db.execSync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS visits (
        id TEXT PRIMARY KEY,
        shop_name TEXT NOT NULL,
        outcome TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        sync_status TEXT NOT NULL DEFAULT 'Pending',
        retry_count INTEGER NOT NULL DEFAULT 0,
        last_sync_attempt TEXT
      );
    `);
    return this.db;
  }

  close(): void {
    if (this.db) {
      this.db.closeSync();
      this.db = null;
    }
  }

  private getDb(): SQLite.SQLiteDatabase {
    if (!this.db) {
      throw new Error('DatabaseService: database is not open. Call open() first.');
    }
    return this.db;
  }

  createVisit(visit: Visit): void {
    this.getDb().runSync(
      `INSERT INTO visits
         (id, shop_name, outcome, notes, created_at, sync_status, retry_count, last_sync_attempt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        visit.id,
        visit.shopName,
        visit.outcome,
        visit.notes,
        visit.createdAt,
        visit.syncStatus,
        visit.retryCount,
        visit.lastSyncAttempt,
      ]
    );
  }

  getVisitById(id: string): Visit | null {
    const row = this.getDb().getFirstSync<VisitRow>(
      `SELECT * FROM visits WHERE id = ?`,
      [id]
    );
    return row ? mapRowToVisit(row) : null;
  }

  getAllVisits(): Visit[] {
    const rows = this.getDb().getAllSync<VisitRow>(
      `SELECT * FROM visits ORDER BY created_at DESC`
    );
    return rows.map(mapRowToVisit);
  }

  getTodayVisits(): Visit[] {
    const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    const rows = this.getDb().getAllSync<VisitRow>(
      `SELECT * FROM visits WHERE date(created_at) = date(?) ORDER BY created_at DESC`,
      [today]
    );
    return rows.map(mapRowToVisit);
  }

  updateVisit(id: string, updates: VisitUpdate): void {
    const fields: string[] = [];
    const params: SQLiteBindValue[] = [];

    if (updates.shopName !== undefined) {
      fields.push('shop_name = ?');
      params.push(updates.shopName);
    }
    if (updates.outcome !== undefined) {
      fields.push('outcome = ?');
      params.push(updates.outcome);
    }
    if (updates.notes !== undefined) {
      fields.push('notes = ?');
      params.push(updates.notes);
    }
    if (updates.syncStatus !== undefined) {
      fields.push('sync_status = ?');
      params.push(updates.syncStatus);
    }
    if (updates.retryCount !== undefined) {
      fields.push('retry_count = ?');
      params.push(updates.retryCount);
    }
    if (updates.lastSyncAttempt !== undefined) {
      fields.push('last_sync_attempt = ?');
      params.push(updates.lastSyncAttempt);
    }

    if (fields.length === 0) return;
    params.push(id);
    this.getDb().runSync(`UPDATE visits SET ${fields.join(', ')} WHERE id = ?`, params);
  }

  getVisitsBySyncStatus(statuses: SyncStatus[]): Visit[] {
    if (statuses.length === 0) return [];
    const placeholders = statuses.map(() => '?').join(', ');
    const rows = this.getDb().getAllSync<VisitRow>(
      `SELECT * FROM visits WHERE sync_status IN (${placeholders}) ORDER BY created_at DESC`,
      statuses
    );
    return rows.map(mapRowToVisit);
  }

  deleteVisit(id: string): void {
    this.getDb().runSync(`DELETE FROM visits WHERE id = ?`, [id]);
  }

  /** Test helper: remove all visits. */
  clearAllVisits(): void {
    this.getDb().execSync(`DELETE FROM visits`);
  }
}

export const databaseService = new DatabaseService();
