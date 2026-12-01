# LORE — System Architecture

> **A little more knowledge, every day.**

LORE is a daily technology and computer science knowledge platform delivering one curated edition per day across six distinct categories: **The Blueprint**, **The Core**, **Under the Surface**, **The Curiosity Cabinet**, **The Tech Dispatch**, and **The Daily Riddle**.

---

## 1. System Context Diagram

```mermaid
flowchart LR
    Visitor["Public Visitor (Browser)"]
    Admin["Administrator (Browser)"]
    LORE["LORE Platform (Modular Monolith)"]
    PG["PostgreSQL Database"]
    Gemini["Google Gemini API"]
    Groq["Groq API (Fallback)"]
    Sources["External Technical Sources"]

    Visitor -->|"Reads editions, articles, archive, riddles (HTTPS)"| LORE
    Admin -->|"Reviews, edits, approves, publishes editions (HTTPS)"| LORE
    LORE -->|"Reads & writes editions, articles, jobs, topic history"| PG
    LORE -->|"Generates structured content drafts (async worker)"| Gemini
    LORE -->|"Optional fallback AI provider (async worker)"| Groq
    LORE -->|"Validates & fetches source metadata (async worker)"| Sources
```

**Key Boundaries:**
- Public visitors never trigger AI calls and require no accounts.
- AI providers and external research sources are only accessed asynchronously by the background generation pipeline.
- Existing published editions remain available even if AI providers or research sources are offline.

---

## 2. Container & Component Architecture

LORE uses a **modular monolith** architecture separated into three logical execution areas within a single repository:

```mermaid
flowchart TB
    subgraph Client["A. Public & Admin Web App (React + Vite + Tailwind)"]
        PublicUI["Public Reader UI (Home, Article, Archive, Riddle)"]
        AdminUI["Admin Editorial UI (Review, Edit, Approve, Publish)"]
        SeasonalTheme["SeasonalTheme Component (Removable Christmas Layer)"]
    end

    subgraph Server["B. Backend API Server (Node.js + Express + Zod)"]
        Router["API v1 Router & Rate Limiter"]
        AuthMW["Admin Auth & CSRF Middleware"]
        EditionMod["Edition Module"]
        ArticleMod["Article Module"]
        AdminMod["Administration Module"]
        PublishMod["Publishing Module (Transactional)"]
        HealthMod["Health & Observability Module"]
    end

    subgraph Worker["C. Background Content Processing Worker"]
        Scheduler["Node-Cron Scheduler (Timezone-aware)"]
        JobRunner["Generation Job Runner (Idempotent)"]
        ResearchMod["Research Module"]
        AIAdapter["AI Provider Adapter (Gemini / Groq)"]
        DedupMod["Deduplication Module"]
        ValidationMod["Validation Engine (Zod + Category Rules)"]
    end

    DB[("PostgreSQL (Prisma ORM)")]

    PublicUI -->|"GET /api/v1/..."| Router
    AdminUI -->|"POST/PATCH /api/v1/admin/..."| Router
    Router --> AuthMW
    Router --> EditionMod
    Router --> ArticleMod
    Router --> HealthMod
    AuthMW --> AdminMod
    AdminMod --> PublishMod
    AdminMod -->|"Enqueues / Retries"| JobRunner

    Scheduler -->|"Triggers daily job"| JobRunner
    JobRunner --> ResearchMod
    JobRunner --> AIAdapter
    JobRunner --> DedupMod
    JobRunner --> ValidationMod

    EditionMod --> DB
    ArticleMod --> DB
    PublishMod --> DB
    JobRunner --> DB
    DedupMod --> DB
```

---

## 3. Data Flow Diagrams

### 3.1 Public Reading Flow

```mermaid
sequenceDiagram
    participant U as Public Visitor
    participant FE as React Frontend
    participant API as Express API
    participant DB as PostgreSQL

    U->>FE: Visits / (Today's Edition)
    FE->>API: GET /api/v1/editions/today
    API->>DB: Query latest PUBLISHED DailyEdition + 6 EditionArticles
    DB-->>API: Edition + 6 Articles
    API-->>FE: 200 OK (Cache-Control: public, max-age=60)
    FE-->>U: Renders 6 category cards

    U->>FE: Clicks an article card
    FE->>API: GET /api/v1/articles/:slug
    API->>DB: Query PUBLISHED Article by slug
    DB-->>API: Article JSONB content + sources
    API-->>FE: 200 OK (Immutable cache headers)
    FE-->>U: Renders Markdown, code blocks, Mermaid diagram
```

### 3.2 Content Generation & Editorial Flow

```mermaid
sequenceDiagram
    participant S as Scheduler / Admin
    participant JR as Generation Job Runner
    participant TH as Topic History (Dedup)
    participant AI as AI Provider (Gemini/Groq)
    participant VAL as Validation Engine
    participant DB as PostgreSQL
    participant ADM as Administrator

    S->>JR: Trigger generation for editionDate
    JR->>DB: Upsert GenerationJob (unique editionDate + jobType)
    JR->>TH: Fetch recent topics & fingerprints
    JR->>AI: Generate 6 category drafts (structured JSON)
    AI-->>JR: Raw JSON responses + token usage
    JR->>VAL: Validate Zod schema, category rules, source URLs
    JR->>TH: Check exact & metadata/semantic similarity
    JR->>DB: Save DRAFT Articles + IN_REVIEW DailyEdition + AWAITING_REVIEW Job
    ADM->>DB: Review, edit, and approve all 6 articles
    ADM->>DB: Publish Edition (Atomic Transaction)
```

---

## 4. Database ER Diagram

```mermaid
erDiagram
    DAILY_EDITIONS {
        uuid id PK
        date edition_date UK
        int edition_number UK
        enum status "GENERATING | IN_REVIEW | READY | PUBLISHED | FAILED"
        timestamp created_at
        timestamp updated_at
        timestamp published_at
    }

    ARTICLES {
        uuid id PK
        string slug UK
        string title
        enum category "BLUEPRINT | CORE | UNDER_SURFACE | CURIOSITY | DISPATCH | RIDDLE"
        text summary
        jsonb content
        string difficulty
        int estimated_reading_minutes
        string[] tags
        jsonb sources
        string topic_fingerprint
        enum status "DRAFT | IN_REVIEW | APPROVED | PUBLISHED | REJECTED"
        timestamp created_at
        timestamp updated_at
        timestamp published_at
    }

    EDITION_ARTICLES {
        uuid id PK
        uuid edition_id FK
        uuid article_id FK
        enum category
        int display_order
    }

    TOPIC_HISTORY {
        uuid id PK
        string normalized_topic
        string original_topic
        enum category
        uuid article_id FK
        string topic_fingerprint
        timestamp published_at
    }

    GENERATION_JOBS {
        uuid id PK
        date edition_date
        string job_type
        enum status "PENDING | RESEARCHING | GENERATING | VALIDATING | AWAITING_REVIEW | COMPLETED | FAILED"
        int attempt_count
        string ai_provider
        string model_id
        timestamp started_at
        timestamp completed_at
        text last_error
        timestamp created_at
        timestamp updated_at
    }

    ADMIN_USERS {
        uuid id PK
        string username UK
        string password_hash
        timestamp created_at
        timestamp last_login_at
    }

    DAILY_EDITIONS ||--o{ EDITION_ARTICLES : "contains (max 6)"
    ARTICLES ||--o{ EDITION_ARTICLES : "assigned to"
    ARTICLES ||--o| TOPIC_HISTORY : "recorded in"
```

**Key Constraints:**
- `EDITION_ARTICLES`: `UNIQUE(edition_id, category)` and `UNIQUE(edition_id, article_id)` enforce that an edition never contains two articles from the same category or the same article twice.
- `GENERATION_JOBS`: `UNIQUE(edition_date, job_type)` prevents concurrent workers from spawning duplicate generation jobs for the same date.

---

## 5. Article & Edition State Diagrams

### 5.1 Article Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT: AI generates draft
    DRAFT --> IN_REVIEW: Validation passes
    IN_REVIEW --> APPROVED: Admin approves
    IN_REVIEW --> REJECTED: Admin rejects
    REJECTED --> DRAFT: Admin edits or regenerates
    APPROVED --> PUBLISHED: Edition published atomically
    PUBLISHED --> [*]
```

### 5.2 Daily Edition Lifecycle

```mermaid
stateDiagram-v2
    [*] --> GENERATING: Job started
    GENERATING --> IN_REVIEW: All 6 drafts created
    GENERATING --> FAILED: Unrecoverable error
    FAILED --> GENERATING: Admin retries job
    IN_REVIEW --> READY: All 6 articles APPROVED
    READY --> PUBLISHED: Atomic publish transaction
    PUBLISHED --> [*]
```

---

## 6. Generation Job Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING: Job queued
    PENDING --> RESEARCHING: Worker claims job
    RESEARCHING --> GENERATING: Topics selected & sources checked
    GENERATING --> VALIDATING: AI structured output received
    VALIDATING --> AWAITING_REVIEW: Schema, source & dedup checks pass
    AWAITING_REVIEW --> COMPLETED: Edition published
    RESEARCHING --> FAILED: Research error
    GENERATING --> FAILED: AI provider error (after retries)
    VALIDATING --> FAILED: Validation / dedup failure
    FAILED --> PENDING: Admin manual retry
```

---

## 7. API Design

All endpoints use `/api/v1` and return a consistent envelope:

**Success:**
```json
{
  "success": true,
  "data": {},
  "meta": {}
}
```

**Error:**
```json
{
  "success": false,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "The requested resource was not found."
  }
}
```

### Public Endpoints
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Application, database, AI provider, and worker health |
| `GET` | `/api/v1/editions/today` | Latest published edition (falls back to most recent published) |
| `GET` | `/api/v1/editions` | Paginated list of published editions |
| `GET` | `/api/v1/editions/:date` | Published edition for a specific `YYYY-MM-DD` date |
| `GET` | `/api/v1/articles` | Paginated published articles with optional `?category=` filter |
| `GET` | `/api/v1/articles/:slug` | Single published article with prev/next navigation in edition |
| `GET` | `/api/v1/search?q=` | Search published articles by title, summary, or tags |

### Protected Admin Endpoints
| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/api/v1/admin/login` | Authenticate admin and set HTTP-only session cookie |
| `POST` | `/api/v1/admin/logout` | Clear admin session cookie |
| `GET` | `/api/v1/admin/me` | Verify current admin session |
| `POST` | `/api/v1/admin/generation-jobs` | Trigger generation job for a date |
| `GET` | `/api/v1/admin/generation-jobs` | List generation jobs and errors |
| `POST` | `/api/v1/admin/generation-jobs/:id/retry` | Retry a failed generation job |
| `GET` | `/api/v1/admin/editions` | List all editions (including drafts/in-review) |
| `GET` | `/api/v1/admin/editions/:id` | Get full edition details with all 6 articles |
| `PATCH` | `/api/v1/admin/articles/:id` | Edit article title, summary, content, tags, or sources |
| `POST` | `/api/v1/admin/articles/:id/approve` | Approve an article |
| `POST` | `/api/v1/admin/articles/:id/reject` | Reject an article with reason |
| `POST` | `/api/v1/admin/editions/:id/publish` | Atomically publish an edition (requires 6 approved articles) |

---

## 8. Failure Handling Strategy

| Scenario | Mitigation |
| :--- | :--- |
| **1. Gemini API unavailable** | Transient retries with exponential backoff (max 3), optional fallback to GroqProvider, public site unaffected. |
| **2. Research provider unavailable** | Graceful degradation to curated topic/source validation; job enters `FAILED` with actionable error if dispatch sources cannot be verified. |
| **3. Invalid AI JSON response** | Strict Zod validation; attempt safe JSON extraction from markdown fences; reject & retry if still invalid. |
| **4. AI response missing required fields** | Category-specific Zod schemas reject incomplete structures before saving. |
| **5. Duplicate generation request** | `UNIQUE(edition_date, job_type)` on `GenerationJobs` and `UNIQUE(edition_date)` on `DailyEditions` prevent duplicates. |
| **6. Two workers processing same edition** | Atomic DB status claim (`UPDATE ... WHERE status IN ('PENDING', 'FAILED')`) ensures only one worker proceeds. |
| **7. Database temporarily unavailable** | Health endpoint reports degraded DB; API returns 503 with clean JSON error without stack traces. |
| **8. Worker crashes mid-generation** | Job remains in intermediate state; stale job detection or admin retry safely resumes/regenerates without duplicate articles. |
| **9. Admin rejects an article** | Article transitions to `REJECTED`; edition cannot be published until replaced/edited and approved. |
| **10. One category fails to generate** | Edition stays `FAILED` or `GENERATING`; partial editions are never published. |
| **11. Publication transaction fails** | Prisma `$transaction` rolls back all status changes atomically. |
| **12. Scheduled job does not execute** | Missed-execution check on startup + manual trigger in Admin UI. |
| **13. No edition exists for today** | `GET /api/v1/editions/today` returns the most recent `PUBLISHED` edition with `isFallback: true` and its actual date. |
| **14. Source URL unavailable** | URL syntax + HEAD/GET reachability check with timeout; unreachable URLs flagged for admin review. |
| **15. Diagram fails to render** | Frontend `MermaidDiagram` error boundary catches parse/render errors and shows a clean fallback block with raw diagram source toggle. |

---

## 9. Security Considerations

- **No Public Accounts:** Zero PII collected; no user registration, login, or `Users` table.
- **Admin Authentication:** Password hashed using Node's `crypto.scrypt` with per-user salt (or configured admin credentials from env), verified via timing-safe comparison. Sessions stored in signed, `HttpOnly`, `SameSite=Lax` cookies.
- **Strict CORS & Headers:** `helmet` security headers, explicit `CORS_ORIGIN` whitelist.
- **Input Validation & Injection Prevention:** All request bodies, params, and queries validated with Zod; Prisma parameterized queries prevent SQL injection.
- **XSS-Safe Rendering:** `react-markdown` without raw HTML passthrough (`rehype-sanitize` if HTML is ever enabled), safe link protocols (`https:` / `http:` only).
- **Rate Limiting:** `express-rate-limit` on public API and stricter limits on `/api/v1/admin/login`.
- **Secrets Management:** `GEMINI_API_KEY`, `GROQ_API_KEY`, `SESSION_SECRET`, `ADMIN_PASSWORD` reside strictly in backend `.env` and are never logged or sent to the client.

---

## 10. Deployment Architecture

- **Frontend:** Static Vite build (`client/dist`) served via CDN or Express static middleware in production.
- **Backend API & Worker:** Node.js Express server (`server/dist`) with in-process `node-cron` scheduler for single-instance deployments, or separate worker entrypoint (`server/dist/worker.js`) for platforms that run dedicated background workers.
- **Database:** Managed PostgreSQL 15+ with automated daily backups and Prisma migrations (`prisma migrate deploy`).
