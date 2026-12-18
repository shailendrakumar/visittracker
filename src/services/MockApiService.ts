import { Visit } from '../models/Visit';

export interface SyncResult {
  success: boolean;
  error?: string;
}

/**
 * Fake API used in place of a real backend.
 *
 * Simulates network latency and intermittent failures so both sync success
 * and sync failure paths can be demonstrated and tested. No real credentials
 * or external endpoints are used.
 */
export class MockApiService {
  private failureRate = 0.3; // 30% of calls fail by default
  private failNextCall = false; // forces the next call to fail (test hook)
  private baseDelayMs = 700; // simulated network latency

  setFailureRate(rate: number): void {
    this.failureRate = Math.max(0, Math.min(1, rate));
  }

  setFailNextCall(value: boolean): void {
    this.failNextCall = value;
  }

  setBaseDelayMs(ms: number): void {
    this.baseDelayMs = Math.max(0, ms);
  }

  async syncVisit(visit: Visit): Promise<SyncResult> {
    await new Promise((resolve) => setTimeout(resolve, this.baseDelayMs));

    if (this.failNextCall) {
      this.failNextCall = false;
      return { success: false, error: 'Simulated API error' };
    }

    if (Math.random() < this.failureRate) {
      return { success: false, error: 'Simulated network timeout' };
    }

    return { success: true };
  }
}

export const mockApiService = new MockApiService();
