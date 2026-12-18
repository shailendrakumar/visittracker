# VisitTracker — Offline-First Field Visit Tracker

A production-style, offline-first React Native field-agent application for recording visits to small shops. Every visit is saved to a local SQLite database immediately, so nothing is ever lost when the network disconnects or the app restarts. Visits are synchronized with a mock API when connectivity is available, with automatic retry of failed syncs.

Built as part of a ~60-minute engineering assignment.

## Features

- **Today's Visits screen** — lists all visits recorded today with shop name, outcome, notes, visit time, and sync status.
- **Add Visit screen** — simple form (shop name, visit outcome, optional notes) with required-field validation.
- **Sync status** — visually distinguishable:
  - Green = Synced
  - Orange = Pending
  - Red = Failed
- **Visit statistics** — total, synced, pending, and failed counts for today.
- **Offline indicator** — shows Online / Offline connectivity status.
- **Manual Retry Failed Sync** — button to re-attempt syncing pending/failed visits.
- **Auto-sync on reconnect** — pending/failed visits sync automatically when internet returns.
- **Floating action button (+)** — record a new visit from anywhere on the Today screen.
- **Empty state** — shown when no visits exist today.
- **Toast/inline messages** — success and failure feedback.
- **Loading indicators** — shown during synchronization.
- **Persistent storage** — visits survive app restarts (Expo SQLite).
- **No data loss** — locally saved visits are never deleted after sync; saving never depends on the network.

## Technology Stack

- [React Native](https://reactnative.dev/) (via Expo SDK 58, managed workflow)
- [TypeScript](https://www.typescriptlang.org/) — strict mode
- [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/) — persistent local storage
- [React Navigation](https://reactnavigation.org/) — native stack navigation
- [@react-native-community/netinfo](https://github.com/react-native-netinfo/react-native-netinfo) — connectivity monitoring
- [expo-vector-icons](https://docs.expo.dev/guides/icons/) — icons (Feather)
- [Jest](https://jestjs.io/) + [@testing-library/react-native](https://callstack.github.io/react-native-testing-library/) — unit tests

## Architecture

The app follows a clean, layered, local-first architecture. UI components never touch the database or sync logic directly.

```
src/
  components/          Reusable UI (VisitCard, MessageBanner, OutcomeSelector)
  screens/             TodayVisitsScreen.tsx, AddVisitScreen.tsx
  navigation/          AppNavigator.tsx (typed stack navigator)
  services/
    DatabaseService.ts   SQLite init + CRUD (single source of truth)
    SyncService.ts       Sync/retry orchestration with in-flight & sync locks
    NetworkService.ts    NetInfo wrapper + auto-sync-on-reconnect wiring
    MockApiService.ts    Fake API with simulated latency & failures
  repositories/
    VisitRepository.ts   Visit data access layer
  models/
    Visit.ts             Visit type, outcomes, sync status, helpers
  constants/
    colors.ts            Professional blue/white design tokens
App.tsx                Entry point rendering the navigator
tests/
  VisitRepositoryAndSync.test.ts
```

### Responsibilities

- **DatabaseService** — Opens/creates the SQLite database, runs the schema migration (`CREATE TABLE IF NOT EXISTS`), and performs all CRUD operations synchronously so visits are written to disk immediately.
- **VisitRepository** — Data access layer used by screens and services. Constructs `Visit` objects, saves new visits with `syncStatus = 'Pending'`, and exposes queries (today's visits, visits needing sync, etc.).
- **NetworkService** — Thin wrapper over NetInfo. Reports online/offline (connected + internet reachable) and triggers a sync when connectivity returns.
- **MockApiService** — Fake backend. Simulates network latency and intermittent failures so both sync success and failure paths can be demonstrated. No real credentials or external endpoints.
- **SyncService** — Orchestrates syncing:
  1. Fetches visits with `syncStatus` of `Pending` or `Failed`.
  2. Calls the mock API for each visit.
  3. On success → `syncStatus = 'Synced'`.
  4. On failure → `syncStatus = 'Failed'`, `retryCount` incremented, `lastSyncAttempt` updated.
  5. Visits are **never deleted** after synchronization.
  6. Guards against duplicate simultaneous syncs (per-visit in-flight set + global syncing lock).
## Database Schema

```sql
CREATE TABLE visits (
  id TEXT PRIMARY KEY,
  shop_name TEXT NOT NULL,
  outcome TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,       -- ISO 8601 timestamp
  sync_status TEXT NOT NULL DEFAULT 'Pending', -- 'Synced' | 'Pending' | 'Failed'
  retry_count INTEGER NOT NULL DEFAULT 0,
  last_sync_attempt TEXT          -- ISO 8601 timestamp, nullable
);
```

## Offline-First Implementation Details

1. **Save locally first.** Every visit is written to SQLite immediately on save, before any network call. Saving never depends on internet connectivity (works in airplane mode).
2. **Pending by default.** New visits are inserted with `syncStatus = 'Pending'`.
3. **Sync when online.** The app detects connectivity via NetInfo and syncs pending/failed visits with the mock API.
4. **Auto-retry on reconnect.** When the device goes from offline → online, pending/failed visits are automatically re-synced. A manual "Retry Failed Sync" button is also available.
5. **Failure is not data loss.** On API failure the visit stays locally with `syncStatus = 'Failed'` and an incremented `retryCount`, ready for the next retry.
6. **Persists across restarts.** SQLite storage survives app termination and redeploys.

## Synchronization and Retry Workflow

```
Save visit locally (Pending)
        |
        v
Detect connectivity (NetInfo)
        |
        v
Find Pending + Failed visits
        |
        v
Call Mock API for each visit
   /              \
success           failure
   |                |
v                  v
Synced           Failed + retryCount++
                                                 ^
                                                 |
                                 Connectivity returns / manual retry
```

- Duplicate simultaneous syncs for the same visit are prevented.
- Only one `syncAllVisits` run executes at a time.

## Installation Instructions

```bash
# Clone the repository
git clone <your-repo-url>
cd VisitTracker

# Install dependencies
npm install
```

## How to Run the App

```bash
# Start the Expo development server
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator
npm run android

# Run in web browser
npm run web
```

Scan the QR code with the Expo Go app (iOS/Android) to run on a physical device.

## How to Run Tests

```bash
# Run the test suite once
npm test

# Run in watch mode
npm run test:watch
```

Tests cover: saving a visit locally, retrieving today's visits, successful sync, API failure → `Failed` with incremented retry count, and retrying a failed visit successfully.

## Screenshots

| Today's Visits | Add New Visit |
|---|---|
| ![Today's Visits placeholder](docs/screenshots/placeholder-today-visits.png) | ![Add Visit placeholder](docs/screenshots/placeholder-add-visit.png) |

> Screenshots are placeholders. Add real screenshots under `docs/screenshots/` after running the app on a simulator/device.

## Known Limitations

- **Mock API only.** Synchronization uses a local mock API (`MockApiService`) with simulated latency and failures. No real backend is integrated — replace `MockApiService.syncVisit` with a real HTTP client to connect a production API.
- **Single-device.** There is no multi-user authentication or cloud backend; visits live on the device's SQLite database.
- **Date boundary.** "Today's visits" is filtered by the device's local date; visits recorded just before midnight may appear in a different day depending on timezone.
- **UI tested manually.** Automated tests cover business logic (repository + sync service); screen rendering is not covered by unit tests.
- **Expo managed workflow.** Uses Expo SQLite; ejecting to bare workflow is not required but would need no changes to the data layer.

## What I Would Improve Next

- Replace `MockApiService` with a real REST API client (e.g., `fetch`/`axios`) with auth headers.
- Add automated rendering tests for screens using `@testing-library/react-native`.
- Add pull-to-refresh on the Today screen.
- Add visit detail/edit screens and the ability to delete a pending visit.
- Add background sync (BackgroundFetch) so visits sync even when the app is closed.
- Add image/photo attachments to visits (optional requirement deprioritized for scope).
- Add offline queue persistence for retry timestamps with exponential backoff.

## License

MIT

