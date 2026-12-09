# Open Requests Exporter

Reads the paginated mock `GET /requests` API (starting at `/requests`, following `next` until `null`) and exports open requests to `open_requests.csv` with columns `id,title`.

Filtering rules:

- Only requests with `status === 'open'` are exported. The status type is limited to `open` or `closed`.
- Requests are skipped if `id` or `title` is missing, is not a string, or is empty/whitespace-only.
- Duplicate IDs are removed; the first valid open occurrence wins, preserving first-seen order. Closed or invalid requests do not block a later valid open request with the same ID.

If a page returns a non-200 status, a `RequestFailedError` includes the failing path and status. If a successful response has a missing body or a non-array `items` field, a `MalformedResponseError` includes the path. Either error stops the export. All pages are fetched before anything is written, and the CSV is written atomically, so an existing file is left untouched if fetching fails.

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

Automated checks (Vitest, `tests/exportOpenRequests.test.ts`) cover:

- Expected CSV for the mock data.
- HTTP failures and malformed response bodies.
- Exact `open` matching, invalid request fields, and deduplication rules.
- CSV escaping and pagination loops.

## AI assistance

Tool: _<name your tool>_. Prompt used: _<paste one prompt>_. Changed/rejected/verified: _<one suggestion and how you checked it>_.
