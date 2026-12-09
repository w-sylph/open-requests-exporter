# Open Requests Exporter

Reads the paginated mock `GET /requests` API (starting at `/requests`, following `next` until `null`) and exports open requests to `open_requests.csv` with columns `id,title`.

Rules: only `status === 'open'` is kept, duplicates are removed by `id` (first open occurrence wins, first-seen order preserved). If any page returns a non-200 status, the failing path and status are printed, the process exits with code 1, and any existing CSV is left untouched (all pages are fetched before anything is written, and the file is written atomically).

## Setup

```
npm install
```

## Run

```
npm start
```

Expected: `Wrote 2 open requests to open_requests.csv` and a CSV containing:

```
id,title
R1,Check meter
R3,"Review pump, then log"
```

Simulate page 2 returning HTTP 503:

```
npm run start:fail
```

Expected: stderr shows `Request failed: GET /requests?page=2 returned HTTP 503 (path: /requests?page=2, status: 503)`, exit code is 1 (`echo $?`), and any existing `open_requests.csv` is unchanged.

## Checks

```
npm test
npm run typecheck
```

Automated checks (Vitest, `tests/exportOpenRequests.test.ts`):

1. Expected CSV for the mock data.
2. Page 2 returns HTTP 503: error carries path and status, existing CSV untouched.

Plus extra unit tests for exact `open` matching, dedupe rules, CSV escaping and pagination loops.

## AI assistance

Tool: _<name your tool>_. Prompt used: _<paste one prompt>_. Changed/rejected/verified: _<one suggestion and how you checked it>_.
