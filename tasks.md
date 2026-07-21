# Reddit Brief – Implementation Tasks

## Task Ordering & Dependencies

Tasks are numbered and ordered by dependency. Each task must be complete before tasks that depend on it begin.

---

## Phase 0 – Project Skeleton

### TASK-001 – Monorepo Root Setup
**Depends on**: —  
**Requirements**: REQ-070, REQ-071  
**Description**: Create root `package.json` with pnpm workspaces config, `pnpm-workspace.yaml`, and `.gitignore`.  
**Completion criteria**:
- `package.json` has workspaces `["apps/*", "packages/*"]`
- `pnpm-workspace.yaml` exists
- `.gitignore` excludes `node_modules/`, `dist/`, `*.db`, `.env`

### TASK-002 – Shared Package Scaffold
**Depends on**: TASK-001  
**Requirements**: REQ-020, REQ-001  
**Description**: Create `packages/shared` with TypeScript config and all shared type definitions exported via barrel.  
**Completion criteria**:
- `packages/shared/src/types/index.ts` exports all interfaces (Interest, Post, Digest, etc.)
- `packages/shared/src/index.ts` re-exports everything
- `tsc` compiles without errors

---

## Phase 1 – API Foundation

### TASK-010 – API Project Config
**Depends on**: TASK-001  
**Requirements**: REQ-070  
**Description**: Create `apps/api/package.json`, `tsconfig.json`, `nest-cli.json`, `jest.config.ts`, `.env.example`, `.env`.  
**Completion criteria**:
- All config files present and syntactically correct
- `strict: true` and `emitDecoratorMetadata: true` in tsconfig

### TASK-011 – Prisma Schema & Migration
**Depends on**: TASK-010  
**Requirements**: REQ-020, REQ-013, REQ-040, REQ-072  
**Description**: Create `apps/api/prisma/schema.prisma` with all models, then run `prisma migrate dev --name init`.  
**Completion criteria**:
- All 6 models defined: Interest, Post, IngestionRun, Digest, DigestItem, ApplicationSetting
- Indices on Post (subreddit, publishedAt, relevanceScore, read)
- Migration applied; `dev.db` created
- `prisma generate` produces Prisma Client

### TASK-012 – Prisma Seed
**Depends on**: TASK-011  
**Requirements**: REQ-045  
**Description**: Create `apps/api/prisma/seed.ts` to insert default ApplicationSettings.  
**Completion criteria**:
- `digest.maxItems` seeded with value `'10'`
- `ingestion.postsPerSubreddit` seeded with value `'25'`

### TASK-013 – Main Application Files
**Depends on**: TASK-010  
**Requirements**: REQ-061, REQ-074, REQ-075  
**Description**: Create `apps/api/src/main.ts` and `apps/api/src/app.module.ts`.  
**Completion criteria**:
- `ValidationPipe` with `whitelist: true, transform: true, forbidNonWhitelisted: true`
- Swagger configured at `/api/docs`
- CORS enabled for `http://localhost:5173`
- `ScheduleModule.forRoot()` imported

### TASK-014 – Prisma Module
**Depends on**: TASK-011, TASK-013  
**Requirements**: REQ-072  
**Description**: Create global `PrismaModule` and `PrismaService` extending `PrismaClient`.  
**Completion criteria**:
- `PrismaService` calls `$connect` on init and `$disconnect` on destroy
- Module is `@Global()` so all other modules can inject it

---

## Phase 2 – Backend Modules

### TASK-020 – Relevance Module
**Depends on**: TASK-014  
**Requirements**: REQ-030, REQ-031  
**Description**: Implement `RelevanceService` with weighted scoring formula and `setWeights()` method.  
**Completion criteria**:
- Score is in `[0, 1]`
- Score increases with higher priority
- Score increases with keyword matches
- Score is deterministic
- All unit tests in `relevance.service.spec.ts` pass

### TASK-021 – Reddit Content Module
**Depends on**: TASK-014  
**Requirements**: REQ-015  
**Description**: Implement `ContentProvider` interface, `RedditProvider` (public JSON API), and `MockContentProvider`. Module selects provider based on env vars.  
**Completion criteria**:
- `RedditProvider` handles 429/403/404 gracefully (returns `[]`)
- `MockContentProvider` returns configurable number of fake posts
- Module exports `CONTENT_PROVIDER` token

### TASK-022 – Interests Module
**Depends on**: TASK-014  
**Requirements**: REQ-001–REQ-005  
**Description**: Implement `InterestsService` and `InterestsController` with full CRUD.  
**Completion criteria**:
- Subreddit stored lowercase
- Duplicate detection returns 409
- Not-found returns 404
- Keywords stored as JSON string
- All integration tests in `interests.controller.spec.ts` pass

### TASK-023 – Posts Module
**Depends on**: TASK-014  
**Requirements**: REQ-021, REQ-022  
**Description**: Implement `PostsService` and `PostsController` with filtering, sorting, and pagination.  
**Completion criteria**:
- All query params applied correctly
- Default orderBy is `relevanceScore`
- Response shape: `{ data, total, page, limit }`
- `updateReadStatus` returns 404 for missing post

### TASK-024 – Ingestion Module
**Depends on**: TASK-020, TASK-021, TASK-022  
**Requirements**: REQ-010–REQ-014  
**Description**: Implement `IngestionService` (with cron) and `IngestionController`.  
**Completion criteria**:
- Cron schedule from `INGESTION_CRON` env var
- IngestionRun status is `success` / `partial` / `failed` as per spec
- Posts are not duplicated (skip if `externalId` exists)
- Relevance score computed at ingestion time
- `[deleted]` authors stored as `null`

### TASK-025 – Summary Provider & Digests Module
**Depends on**: TASK-023  
**Requirements**: REQ-040–REQ-045  
**Description**: Implement `LocalSummaryProvider`, `DigestsService`, and `DigestsController`.  
**Completion criteria**:
- Posts selected from last 24 hours
- `maxItems` read from ApplicationSetting
- Each item has a generated summary
- Overall summary generated from item summaries
- Unit tests in `digests.service.spec.ts` pass

### TASK-026 – Settings Module
**Depends on**: TASK-014  
**Requirements**: REQ-045  
**Description**: Implement `SettingsService` and `SettingsController` with upsert and default-seeding.  
**Completion criteria**:
- `GET /settings` returns all settings (seeds defaults if absent)
- `PUT /settings/:key` creates or updates

### TASK-027 – Health Module
**Depends on**: TASK-014  
**Requirements**: REQ-060  
**Description**: Implement `HealthController` with database connectivity check.  
**Completion criteria**:
- `GET /health` returns `{ status, uptime, timestamp, database }`
- `database: 'error'` when DB is unreachable

---

## Phase 3 – Frontend

### TASK-030 – Web App Scaffold
**Depends on**: TASK-001  
**Requirements**: REQ-054  
**Description**: Create `apps/web` with Vite + React + TypeScript config, `index.html`, entry point, global CSS, routing.  
**Completion criteria**:
- `vite.config.ts` proxies `/api` to `http://localhost:3001`
- `tsconfig.json` has `strict: true`
- `App.tsx` has navigation to all 4 pages
- `tsc --noEmit` passes

### TASK-031 – API Client
**Depends on**: TASK-030  
**Requirements**: REQ-050–REQ-053  
**Description**: Create `apps/web/src/api/client.ts` with typed fetch wrappers for all endpoints.  
**Completion criteria**:
- All API endpoints covered
- Typed request/response interfaces
- Throws `Error` with status code on non-OK response

### TASK-032 – Dashboard Page
**Depends on**: TASK-031  
**Requirements**: REQ-050  
**Description**: Implement `Dashboard.tsx` showing latest digest, run ingestion button, generate digest button.  
**Completion criteria**:
- Latest digest loaded on mount
- Ingestion trigger and digest generation wired up
- Error state displayed
- Loading state displayed

### TASK-033 – Posts Page
**Depends on**: TASK-031  
**Requirements**: REQ-051  
**Description**: Implement `Posts.tsx` with filters, sort, pagination, and read/unread toggle.  
**Completion criteria**:
- All filter/sort query params sent to API
- Pagination controls work
- `Mark read` / `✓ Read` toggle calls `updateReadStatus`
- Read posts shown with reduced opacity

### TASK-034 – Settings Page
**Depends on**: TASK-031  
**Requirements**: REQ-052  
**Description**: Implement `Settings.tsx` with add/enable/disable/delete subreddit interests.  
**Completion criteria**:
- Add form validates subreddit name (Enter key works)
- Keywords parsed as comma-separated list
- Toggle active/inactive
- Delete with confirmation

### TASK-035 – Ingestion History Page
**Depends on**: TASK-031  
**Requirements**: REQ-053  
**Description**: Implement `IngestionHistory.tsx` listing runs with status, counts, errors.  
**Completion criteria**:
- Status-colored left border (green/orange/red/blue)
- Duration calculation shown
- Errors in collapsible `<details>`
- Refresh button

---

## Phase 4 – Tests & Verification

### TASK-040 – API Unit Tests
**Depends on**: TASK-020, TASK-025  
**Requirements**: REQ-030, REQ-040  
**Description**: Verify `relevance.service.spec.ts` and `digests.service.spec.ts` pass.  
**Completion criteria**:
- 7 RelevanceService tests pass
- 2 DigestsService tests pass

### TASK-041 – API Integration Tests
**Depends on**: TASK-022  
**Requirements**: REQ-001–REQ-004  
**Description**: Verify `interests.controller.spec.ts` passes.  
**Completion criteria**:
- GET /interests, POST /interests (success + conflict + validation), DELETE /interests/:id tests pass

### TASK-042 – Web TypeScript Check
**Depends on**: TASK-030, TASK-031, TASK-032, TASK-033, TASK-034, TASK-035  
**Requirements**: REQ-070  
**Description**: Run `tsc --noEmit` in `apps/web`.  
**Completion criteria**:
- Zero TypeScript errors

---

## Phase 5 – Documentation & Polish

### TASK-050 – requirements.md
**Depends on**: —  
**Description**: Write comprehensive requirements document.  
**Completion criteria**: File exists with REQ-001 through REQ-075 covering all feature areas.

### TASK-051 – design.md
**Depends on**: TASK-050  
**Description**: Write design document with Mermaid diagrams.  
**Completion criteria**: File exists with ER diagram, component diagram, and two sequence diagrams.

### TASK-052 – tasks.md
**Depends on**: TASK-051  
**Description**: This file.  
**Completion criteria**: File exists with all tasks numbered, dependencies listed, completion criteria defined.

---

## Summary Table

| Task | Title | Phase | Depends On |
|------|-------|-------|------------|
| TASK-001 | Monorepo Root Setup | 0 | — |
| TASK-002 | Shared Package Scaffold | 0 | TASK-001 |
| TASK-010 | API Project Config | 1 | TASK-001 |
| TASK-011 | Prisma Schema & Migration | 1 | TASK-010 |
| TASK-012 | Prisma Seed | 1 | TASK-011 |
| TASK-013 | Main Application Files | 1 | TASK-010 |
| TASK-014 | Prisma Module | 1 | TASK-011, TASK-013 |
| TASK-020 | Relevance Module | 2 | TASK-014 |
| TASK-021 | Reddit Content Module | 2 | TASK-014 |
| TASK-022 | Interests Module | 2 | TASK-014 |
| TASK-023 | Posts Module | 2 | TASK-014 |
| TASK-024 | Ingestion Module | 2 | TASK-020, TASK-021, TASK-022 |
| TASK-025 | Summary Provider & Digests Module | 2 | TASK-023 |
| TASK-026 | Settings Module | 2 | TASK-014 |
| TASK-027 | Health Module | 2 | TASK-014 |
| TASK-030 | Web App Scaffold | 3 | TASK-001 |
| TASK-031 | API Client | 3 | TASK-030 |
| TASK-032 | Dashboard Page | 3 | TASK-031 |
| TASK-033 | Posts Page | 3 | TASK-031 |
| TASK-034 | Settings Page | 3 | TASK-031 |
| TASK-035 | Ingestion History Page | 3 | TASK-031 |
| TASK-040 | API Unit Tests | 4 | TASK-020, TASK-025 |
| TASK-041 | API Integration Tests | 4 | TASK-022 |
| TASK-042 | Web TypeScript Check | 4 | TASK-030–TASK-035 |
| TASK-050 | requirements.md | 5 | — |
| TASK-051 | design.md | 5 | TASK-050 |
| TASK-052 | tasks.md | 5 | TASK-051 |
