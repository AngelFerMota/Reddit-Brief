# Reddit Brief – Requirements

## Overview

Reddit Brief is a personal Reddit aggregator that periodically fetches posts from a curated list of subreddits, scores them for relevance, and presents them as a concise daily digest. The system is designed for a single user.

---

## 1. Interests Management

### REQ-001 – Add Subreddit
The system shall allow the user to add a subreddit as an interest by providing its name (1–21 alphanumeric/underscore characters). The name is stored in lowercase.

**Acceptance Criteria (EARS):**
- WHEN the user posts a valid subreddit name to `POST /interests`, THEN the system shall create an Interest record with `active = true`, `priority = 3` (default), and `keywords = []`.
- WHEN the user posts a subreddit name that already exists (case-insensitive), THEN the system shall return HTTP 409 Conflict.
- WHEN the user posts an invalid subreddit name (contains spaces or special characters), THEN the system shall return HTTP 400 Bad Request.

### REQ-002 – List Interests
The system shall return all interests ordered by creation date ascending.

**Acceptance Criteria:**
- WHEN `GET /interests` is called, THEN the system shall return an array of all Interest objects.

### REQ-003 – Update Interest
The system shall allow updating subreddit name, active flag, keywords list, or priority.

**Acceptance Criteria:**
- WHEN the user patches an interest with `active: false`, THEN the interest shall be excluded from future ingestion runs.
- WHEN the user patches with a duplicate subreddit name, THEN HTTP 409 shall be returned.
- WHEN the user patches a non-existent id, THEN HTTP 404 shall be returned.

### REQ-004 – Delete Interest
The system shall allow deleting an interest by id.

**Acceptance Criteria:**
- WHEN `DELETE /interests/:id` is called for a valid id, THEN the system shall respond HTTP 204 No Content.
- WHEN called with a non-existent id, THEN HTTP 404 shall be returned.

### REQ-005 – Priority
Each interest shall have a priority from 1 (lowest) to 5 (highest) that influences relevance scoring.

---

## 2. Post Collection (Ingestion)

### REQ-010 – Scheduled Ingestion
The system shall automatically fetch new posts from all active subreddits on a configurable cron schedule (default: every 6 hours).

**Acceptance Criteria:**
- WHEN the cron fires, THEN the system shall create an IngestionRun record with `status = 'running'`, fetch posts from each active subreddit, and update the run record on completion.

### REQ-011 – Manual Ingestion Trigger
The system shall allow the user to trigger an ingestion run on demand via `POST /ingestion-runs`.

### REQ-012 – Duplicate Prevention
The system shall not save a post if a post with the same `externalId` already exists.

**Acceptance Criteria:**
- WHEN a post with the same Reddit post id is encountered, THEN it shall be counted as `skipped` and not re-inserted.

### REQ-013 – Ingestion Run Record
Each ingestion run shall record: start time, finish time, status (`running` | `success` | `partial` | `failed`), `fetched`, `saved`, `skipped`, and a list of error messages.

**Acceptance Criteria:**
- WHEN all subreddits are fetched without error, THEN `status = 'success'`.
- WHEN some subreddits encounter errors, THEN `status = 'partial'`.
- WHEN the entire run fails before completion, THEN `status = 'failed'`.

### REQ-014 – Run History
The system shall expose `GET /ingestion-runs` returning the 50 most recent runs ordered newest first.

### REQ-015 – Provider Abstraction
The ingestion system shall use a `ContentProvider` interface, with a real Reddit provider and a mock provider used when credentials are absent.

---

## 3. Post Data

### REQ-020 – Post Fields
Each collected post shall store: `externalId`, `subreddit`, `title`, `body` (nullable), `author` (nullable; omitted if deleted), `url`, `score`, `numComments`, `publishedAt` (UTC), `collectedAt` (UTC), `read` (default false), `relevanceScore`.

### REQ-021 – List Posts
The system shall expose `GET /posts` with optional query parameters:
- `subreddit` – filter by subreddit
- `read` – filter by read status (boolean)
- `from` / `to` – filter by `publishedAt` date range (ISO 8601)
- `orderBy` – `relevance` | `date` | `score` (default: `relevance`)
- `page` / `limit` – pagination (default: page 1, limit 20)

**Acceptance Criteria:**
- WHEN `orderBy=date`, THEN posts shall be ordered by `publishedAt` descending.
- WHEN `orderBy=score`, THEN posts shall be ordered by `score` descending.
- WHEN `orderBy=relevance` (default), THEN posts shall be ordered by `relevanceScore` descending.
- The response shall include `{ data, total, page, limit }`.

### REQ-022 – Mark Read/Unread
The system shall allow marking a post read or unread via `PATCH /posts/:id/read-status` with body `{ read: boolean }`.

---

## 4. Relevance Calculation

### REQ-030 – Relevance Score
The system shall compute a relevance score in `[0, 1]` for each post at ingestion time using a weighted formula.

**Formula components:**
| Component | Weight | Description |
|-----------|--------|-------------|
| Priority | 2.0 | Interest priority (1–5 normalized to 0–1) |
| Keyword match | 1.5 | Fraction of keywords found in title+body |
| Upvote score | 1.0 | Normalized (capped at 1000) |
| Comment count | 0.5 | Normalized (capped at 200) |

**Acceptance Criteria:**
- WHEN all inputs are at minimum, THEN the relevance score shall be 0.
- WHEN priority increases with all other inputs equal, THEN the score shall increase.
- WHEN keywords match the title, THEN the score shall be higher than when they do not.
- The score shall always be in `[0.0, 1.0]`.
- The calculation shall be deterministic.

### REQ-031 – Configurable Weights
The `RelevanceService` shall expose a `setWeights()` method to override the default weights for testing and future configuration.

---

## 5. Daily Digest

### REQ-040 – Generate Digest
The system shall allow the user to generate a digest on demand via `POST /digests`. A digest selects the top N posts from the last 24 hours ordered by relevance score.

**Acceptance Criteria:**
- WHEN `POST /digests` is called, THEN the system shall select up to `digest.maxItems` posts published in the last 24 hours, ordered by `relevanceScore` descending.
- WHEN no posts exist in the last 24 hours, THEN an empty digest shall be created.

### REQ-041 – Digest Items
Each digest item shall include: `postId`, `title`, `subreddit`, `url`, `summary`, `relevanceScore`.

### REQ-042 – Overall Summary
Each digest shall include an overall summary string derived from the item summaries.

### REQ-043 – Summary Provider Abstraction
The digest system shall use a `SummaryProvider` interface. The default implementation (`LocalSummaryProvider`) produces truncated text summaries without an external API.

### REQ-044 – List / Get Digests
The system shall expose `GET /digests` (all, newest first) and `GET /digests/:id` (single).

### REQ-045 – Max Items Setting
The maximum number of digest items shall be configurable via the `digest.maxItems` application setting (default: 10).

---

## 6. User Interface

### REQ-050 – Dashboard Page
The UI shall display the most recent digest, including the overall summary and individual post items. It shall provide buttons to trigger ingestion and generate a new digest.

### REQ-051 – Posts Page
The UI shall display paginated posts with filters for subreddit, read status, and sort order. Each post shall show: title (linked), subreddit, author, score, comment count, relevance score, date. The user shall be able to mark posts read/unread.

### REQ-052 – Settings Page
The UI shall allow the user to add, enable/disable, and delete subreddit interests. Each interest shows subreddit name, priority, and keywords.

### REQ-053 – Ingestion History Page
The UI shall display the list of ingestion runs with status, timestamps, counts (fetched/saved/skipped), and any errors.

### REQ-054 – Navigation
The UI shall provide persistent navigation between all four pages (Dashboard, Posts, Settings, History).

### REQ-055 – Error Display
The UI shall display user-friendly error messages when API calls fail.

---

## 7. History / Observability

### REQ-060 – Health Endpoint
The system shall expose `GET /health` returning `{ status, uptime, timestamp, database }`.

### REQ-061 – Swagger Documentation
All API endpoints shall be documented via Swagger UI at `/api/docs`.

### REQ-062 – Structured Logging
The backend shall log ingestion events (start, per-subreddit result, errors, completion) using NestJS Logger.

---

## Non-Functional Requirements

### REQ-070 – TypeScript Strict Mode
All TypeScript code (API and web) shall compile with `strict: true`. No `any` types unless unavoidable.

### REQ-071 – REST API
The API shall follow REST conventions with appropriate HTTP status codes (200, 201, 204, 400, 404, 409).

### REQ-072 – SQLite + Prisma
The database shall be SQLite, accessed exclusively through the Prisma ORM with migration-tracked schema.

### REQ-073 – UTC Dates
All dates shall be stored and transmitted in UTC. ISO 8601 format shall be used in API responses.

### REQ-074 – CORS
The API shall allow cross-origin requests from the web frontend (default: `http://localhost:5173`).

### REQ-075 – Validation
All incoming request bodies shall be validated with `class-validator`. Invalid requests shall return HTTP 400.

---

## Error Cases & Boundary Behaviors

| Scenario | Expected Behavior |
|----------|------------------|
| Reddit API returns 429 | Log warning, treat subreddit as 0 posts, continue run |
| Reddit API returns 404 | Log warning, treat subreddit as 0 posts, continue run |
| Reddit API returns 403 | Log warning, treat subreddit as 0 posts, continue run |
| No active interests | Run completes immediately with `status = 'success'`, 0 fetched |
| Digest with 0 posts in last 24h | Empty items array, generic summary |
| Invalid page/limit values | HTTP 400 |
| Delete interest with associated posts | Posts remain; only Interest record is deleted |

---

## Out of Scope

- Multi-user support / authentication
- Real-time updates (WebSocket/SSE)
- AI-powered summaries (interface is defined but only local summarizer implemented)
- Reddit OAuth (uses public API or mock provider)
- Email / push notifications
- Docker / container deployment
- Post editing or annotation
