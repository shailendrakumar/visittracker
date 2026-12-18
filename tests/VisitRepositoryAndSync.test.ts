/// <reference types="jest" />

import { visitRepository } from '../src/repositories/VisitRepository';
import { syncService } from '../src/services/SyncService';
import { databaseService } from '../src/services/DatabaseService';
import { mockApiService } from '../src/services/MockApiService';
import { Visit, SyncStatus } from '../src/models/Visit';

// In-memory fake for DatabaseService so repository + sync logic can be tested
// without a real SQLite connection or network.
const storedVisits: Visit[] = [];

jest.mock('../src/services/DatabaseService', () => ({
  databaseService: {
    open: jest.fn(),
    isOpen: jest.fn(() => true),
    createVisit: jest.fn((visit: Visit) => {
      storedVisits.push(visit);
    }),
    getVisitById: jest.fn((id: string) =>
      storedVisits.find((v) => v.id === id) ?? null
    ),
    getAllVisits: jest.fn(() => [...storedVisits]),
    getTodayVisits: jest.fn(() => {
      const today = new Date().toISOString().slice(0, 10);
      return [...storedVisits].filter((v) => v.createdAt.slice(0, 10) === today);
    }),
    getVisitsBySyncStatus: jest.fn((statuses: SyncStatus[]) =>
      [...storedVisits].filter((v) => statuses.includes(v.syncStatus))
    ),
    updateVisit: jest.fn((id: string, updates: Partial<Visit>) => {
      const visit = storedVisits.find((v) => v.id === id);
      if (visit) Object.assign(visit, updates);
    }),
    clearAllVisits: jest.fn(() => {
      storedVisits.length = 0;
    }),
  },
}));

// Controllable fake for MockApiService.
let mockShouldFail = false;
let mockSyncCallCount = 0;

jest.mock('../src/services/MockApiService', () => ({
  mockApiService: {
    syncVisit: jest.fn(async () => {
      mockSyncCallCount += 1;
      if (mockShouldFail) {
        return { success: false, error: 'Simulated API error' };
      }
      return { success: true };
    }),
    setFailureRate: jest.fn(),
    setFailNextCall: jest.fn((value: boolean) => {
      mockShouldFail = value;
    }),
    setBaseDelayMs: jest.fn(),
  },
}));

const mockedDatabaseService = databaseService as jest.Mocked<
  typeof databaseService
>;
const mockedMockApiService = mockApiService as jest.Mocked<typeof mockApiService>;

const buildVisitInput = (overrides: Partial<Visit> = {}) => ({
  shopName: 'Corner Grocery',
  outcome: 'Successful' as const,
  notes: 'Test note',
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
  visitRepository.clearAllVisits();
  mockShouldFail = false;
  mockSyncCallCount = 0;
});

describe('VisitRepository', () => {
  it('saves a visit locally with Pending sync status', () => {
    const input = buildVisitInput();
    const visit = visitRepository.saveVisit(input);

    expect(visit.id).toBeDefined();
    expect(visit.shopName).toBe('Corner Grocery');
    expect(visit.outcome).toBe('Successful');
    expect(visit.notes).toBe('Test note');
    expect(visit.syncStatus).toBe('Pending');
    expect(visit.retryCount).toBe(0);
    expect(visit.lastSyncAttempt).toBeNull();
    expect(typeof visit.createdAt).toBe('string');

    const stored = visitRepository.getVisitById(visit.id);
    expect(stored).not.toBeNull();
    expect(stored?.id).toBe(visit.id);
    expect(mockedDatabaseService.createVisit).toHaveBeenCalledTimes(1);
  });

  it('retrieves today\'s visits', () => {
    visitRepository.saveVisit(buildVisitInput({ shopName: 'Shop A' }));
    visitRepository.saveVisit(buildVisitInput({ shopName: 'Shop B' }));

    const today = visitRepository.getTodayVisits();
    expect(today.length).toBe(2);
    expect(today.every((v) => v.syncStatus === 'Pending')).toBe(true);
  });

  it('returns empty when there are no visits today', () => {
    expect(visitRepository.getTodayVisits()).toEqual([]);
  });
});
describe('SyncService', () => {
  it('successfully synchronizes a pending visit', async () => {
    const visit = visitRepository.saveVisit(buildVisitInput());
    expect(visit.syncStatus).toBe('Pending');

    const result = await syncService.syncAllVisits();

    expect(result.synced).toBe(1);
    expect(result.failed).toBe(0);
    expect(mockedMockApiService.syncVisit).toHaveBeenCalledTimes(1);

    const stored = visitRepository.getVisitById(visit.id);
    expect(stored?.syncStatus).toBe('Synced');
    expect(stored?.retryCount).toBe(0);
    expect(stored?.lastSyncAttempt).not.toBeNull();
    expect(syncService.isSyncing()).toBe(false);
  });

  it('marks a visit Failed and increments retryCount on API failure', async () => {
    mockShouldFail = true;
    const visit = visitRepository.saveVisit(buildVisitInput());

    const result = await syncService.syncAllVisits();

    expect(result.synced).toBe(0);
    expect(result.failed).toBe(1);

    const stored = visitRepository.getVisitById(visit.id);
    expect(stored?.syncStatus).toBe('Failed');
    expect(stored?.retryCount).toBe(1);
    expect(stored?.lastSyncAttempt).not.toBeNull();

    // Visit is never deleted after a failed sync.
    expect(visitRepository.getVisitById(visit.id)).not.toBeNull();
    expect(syncService.isSyncing()).toBe(false);
  });

  it('retries a failed visit successfully', async () => {
    mockShouldFail = true;
    const visit = visitRepository.saveVisit(buildVisitInput());

    await syncService.syncAllVisits();
    let stored = visitRepository.getVisitById(visit.id);
    expect(stored?.syncStatus).toBe('Failed');
    expect(stored?.retryCount).toBe(1);

    mockShouldFail = false;
    await syncService.syncAllVisits();
    stored = visitRepository.getVisitById(visit.id);
    expect(stored?.syncStatus).toBe('Synced');
    expect(stored?.retryCount).toBe(1);
    expect(mockedMockApiService.syncVisit).toHaveBeenCalledTimes(2);
  });

  it('blocks a duplicate sync while one is already in progress', async () => {
    visitRepository.saveVisit(buildVisitInput());
    const first = syncService.syncAllVisits();
    const second = syncService.syncAllVisits();
    const [firstResult, secondResult] = await Promise.all([first, second]);

    expect(firstResult.synced).toBe(1);
    expect(secondResult.error).toBe('A sync is already in progress');
    expect(syncService.isSyncing()).toBe(false);
  });
});

