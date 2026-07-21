# Reddit Brief – Design Document

## 1. Architecture Overview

Reddit Brief is a monorepo with three packages:

```
reddit-brief/
├── apps/
│   ├── api/          # NestJS backend (port 3001)
│   └── web/          # React + Vite frontend (port 5173)
└── packages/
    └── shared/       # Shared TypeScript types
```

The web app proxies `/api/*` to the backend via Vite dev-server proxy. In production both can be served from the same host (API serves the built web assets).

---

## 2. Component Architecture

```mermaid
graph TD
    Browser["Browser (React SPA)"]
    Vite["Vite Dev Server :5173"]
    API["NestJS API :3001"]
    SQLite[("SQLite DB")]
    Reddit["Reddit Public API"]

    Browser --> Vite
    Vite -- "/api proxy" --> API
    API --> SQLite
    API -- "ContentProvider" --> Reddit

    subgraph API Modules
        Health["HealthModule"]
        Interests["InterestsModule"]
        Posts["PostsModule"]
        Ingestion["IngestionModule"]
        Digests["DigestsModule"]
        Settings["SettingsModule"]
        Prisma["PrismaModule (global)"]
        Relevance["RelevanceModule"]
        RedditContent["RedditContentModule"]
    end

    Ingestion --> Interests
    Ingestion --> Relevance
    Ingestion --> RedditContent
    Digests --> Posts
```

---

## 3. Data Model

```mermaid
erDiagram
    Interest {
        Int id PK
        String subreddit UK
        Boolean active
        String keywords
        Int priority
        DateTime createdAt
        DateTime updatedAt
    }

    Post {
        Int id PK
        String externalId UK
        String subreddit
        String title
        String body
        String author
        String url
        Int score
        Int numComments
        DateTime publishedAt
        DateTime collectedAt
        Boolean read
        Float relevanceScore
    }

    IngestionRun {
        Int id PK
        DateTime startedAt
        DateTime finishedAt
        String status
        Int fetched
        Int saved
        Int skipped
        String errors
    }

    Digest {
        Int id PK
        DateTime generatedAt
        String summary
        Int maxItems
    }

    DigestItem {
        Int id PK
        Int digestId FK
        Int postId FK
        String title
        String subreddit
        String url
        String summary
        Float relevanceScore
    }

    ApplicationSetting {
        String key PK
        String value
        String description
        DateTime updatedAt
    }

    Digest ||--o{ DigestItem : "items"
    Post ||--o{ DigestItem : "featured in"
```

### Indices
| Table | Index | Rationale |
|-------|-------|-----------|
| Post | subreddit | Filter by subreddit |
| Post | publishedAt | Date range queries |
| Post | relevanceScore | Default ordering |
| Post | read | Filter unread |

---

## 4. Main Flows

### 4.1 Ingestion Flow

```mermaid
sequenceDiagram
    participant Scheduler
    participant IngestionService
    participant DB as Prisma/SQLite
    participant ContentProvider
    participant RelevanceService

    Scheduler->>IngestionService: runScheduled() [cron]
    IngestionService->>DB: create IngestionRun { status: running }
    IngestionService->>DB: findActive interests
    loop For each active Interest
        IngestionService->>ContentProvider: getRecentPosts(subreddit)
        ContentProvider-->>IngestionService: RedditPost[]
        loop For each post
            IngestionService->>DB: findUnique by externalId
            alt already exists
                IngestionService->>IngestionService: skipped++
            else new post
                IngestionService->>RelevanceService: calculate(input)
                RelevanceService-->>IngestionService: score (0..1)
                IngestionService->>DB: create Post
                IngestionService->>IngestionService: saved++
            end
        end
    end
    IngestionService->>DB: update IngestionRun { status, fetched, saved, skipped, errors }
```

### 4.2 Digest Generation Flow

```mermaid
sequenceDiagram
    participant User
    participant DigestsController
    participant DigestsService
    participant DB as Prisma/SQLite
    participant SummaryProvider

    User->>DigestsController: POST /digests
    DigestsController->>DigestsService: generate()
    DigestsService->>DB: findUnique ApplicationSetting "digest.maxItems"
    DigestsService->>DB: findMany Posts (last 24h, order by relevanceScore, take N)
    loop For each Post
        DigestsService->>SummaryProvider: summarizePost(title, body, subreddit)
        SummaryProvider-->>DigestsService: summary string
    end
    DigestsService->>SummaryProvider: summarizeCollection(summaries[])
    SummaryProvider-->>DigestsService: overall summary
    DigestsService->>DB: create Digest with DigestItems
    DB-->>DigestsService: Digest (with items)
    DigestsService-->>DigestsController: Digest
    DigestsController-->>User: 201 Digest
```

---

## 5. API Endpoints

### Interests
| Method | Path | Description | Body | Response |
|--------|------|-------------|------|----------|
| GET | /interests | List all | — | Interest[] |
| POST | /interests | Create | `{ subreddit, keywords?, priority? }` | 201 Interest |
| PATCH | /interests/:id | Update | `{ subreddit?, active?, keywords?, priority? }` | Interest |
| DELETE | /interests/:id | Delete | — | 204 |

### Posts
| Method | Path | Description | Query | Response |
|--------|------|-------------|-------|----------|
| GET | /posts | List posts | `subreddit, read, from, to, orderBy, page, limit` | PaginatedPosts |
| PATCH | /posts/:id/read-status | Mark read | — | Body `{ read: boolean }` | Post |

### Ingestion
| Method | Path | Description | Response |
|--------|------|-------------|----------|
| POST | /ingestion-runs | Trigger run | IngestionRun |
| GET | /ingestion-runs | List last 50 | IngestionRun[] |

### Digests
| Method | Path | Description | Response |
|--------|------|-------------|----------|
| POST | /digests | Generate digest | 201 Digest |
| GET | /digests | List all | Digest[] |
| GET | /digests/:id | Get one | Digest |

### Settings
| Method | Path | Description | Response |
|--------|------|-------------|----------|
| GET | /settings | List all | ApplicationSetting[] |
| PUT | /settings/:key | Upsert | ApplicationSetting |

### Health
| Method | Path | Description | Response |
|--------|------|-------------|----------|
| GET | /health | Health check | HealthStatus |

---

## 6. Provider Interfaces

### ContentProvider

```typescript
interface ContentProvider {
  getRecentPosts(subreddit: string, limit?: number): Promise<RedditPost[]>;
}
```

Implementations:
- **RedditProvider** – fetches from `https://www.reddit.com/r/:sub/new.json` using public API
- **MockContentProvider** – returns deterministic mock data; used when `REDDIT_CLIENT_ID` is absent

Selection: `RedditContentModule` checks env vars at module load time and provides the appropriate class.

### SummaryProvider

```typescript
interface SummaryProvider {
  summarizePost(input: SummaryInput): Promise<string>;
  summarizeCollection(summaries: string[]): Promise<string>;
}
```

Implementations:
- **LocalSummaryProvider** – truncates title + body to produce a local summary (no external API)
- Future: **OpenAiSummaryProvider** – calls GPT-4 when `OPENAI_API_KEY` is set

---

## 7. Relevance Score Formula

```
score = (
  priorityWeight × priorityNorm +
  keywordMatchWeight × keywordMatchNorm +
  scoreWeight × scoreNorm +
  commentsWeight × commentsNorm
) / maxPossible
```

Where:
- `priorityNorm = (priority - 1) / 4`  → range [0, 1]
- `keywordMatchNorm = matchCount / keywordsLength`  → range [0, 1]; 0 if no keywords
- `scoreNorm = min(redditScore / 1000, 1)`
- `commentsNorm = min(numComments / 200, 1)`
- `maxPossible = priorityWeight + keywordMatchWeight + scoreWeight + commentsWeight`

Default weights: priority=2.0, keyword=1.5, score=1.0, comments=0.5 → maxPossible=5.0

---

## 8. Error Handling Strategy

| Layer | Strategy |
|-------|----------|
| Controller | NestJS global `ValidationPipe` – 400 for bad input |
| Service – not found | Throw `NotFoundException` → 404 |
| Service – conflict | Throw `ConflictException` → 409 |
| Ingestion – per-subreddit | Catch, log, add to `errors[]`, continue |
| Reddit 429 | Return `[]`, log warning |
| Reddit 404/403 | Return `[]`, log warning |
| Unhandled | NestJS default exception filter → 500 |

---

## 9. Security Considerations

- **Input validation**: All DTOs validated with `class-validator`; `whitelist: true` strips unknown fields
- **SQL injection**: Prisma parameterised queries prevent SQL injection
- **CORS**: Restricted to `http://localhost:5173` in development
- **No secrets in code**: Credentials read from environment variables only
- **Author handling**: `[deleted]` Reddit usernames stored as `null`
- **Out of scope**: Authentication (single-user local app), rate limiting

---

## 10. Test Strategy

| Layer | Tool | What is tested |
|-------|------|----------------|
| RelevanceService | Jest (unit) | Score calculation, edge cases, determinism |
| DigestsService | Jest (unit + mocks) | generate() logic, maxItems from settings |
| InterestsController | Jest + supertest (integration) | HTTP status codes, validation, conflict |
| Frontend components | Vitest + React Testing Library | Render smoke tests |

Integration tests use `PrismaService` mocked via `jest.fn()` — no real database needed.

---

## 11. Architecture Decision Records

### ADR-001 – SQLite over PostgreSQL
**Decision**: Use SQLite as the primary database.  
**Rationale**: Single-user personal tool; no multi-process write concurrency; zero-infrastructure setup; easily backed up as a file.  
**Consequences**: Not suitable for multi-user or high-write-concurrency scenarios.

### ADR-002 – Mock Provider as Default
**Decision**: Use `MockContentProvider` when `REDDIT_CLIENT_ID` is absent.  
**Rationale**: Enables development and testing without Reddit credentials; no accidental real API calls in CI.  
**Consequences**: Must set env vars for real data ingestion.

### ADR-003 – Local Summary Provider
**Decision**: Default summary implementation truncates text locally.  
**Rationale**: Avoids OpenAI API dependency for basic functionality; SummaryProvider interface allows future upgrade.  
**Consequences**: Summaries are not AI-generated by default.

### ADR-004 – Keywords and Errors as JSON strings in SQLite
**Decision**: Store `keywords` (Interest) and `errors` (IngestionRun) as JSON-serialised strings.  
**Rationale**: SQLite has no native array type; Prisma doesn't support JSON arrays for SQLite in the same way as PostgreSQL.  
**Consequences**: Application code must `JSON.parse`/`JSON.stringify` these fields.

### ADR-005 – Monorepo with pnpm workspaces
**Decision**: Use pnpm workspaces for the monorepo.  
**Rationale**: Efficient disk usage via hard-linked store; native workspace protocol; fast installs.  
**Consequences**: Requires pnpm CLI; `npm install` works per-package as a fallback.
