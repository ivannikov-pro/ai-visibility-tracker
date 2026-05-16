# Architecture — ai-visibility-tracker

## Overview

Web-based AI-readiness audit + tracking tool. Open-source MIT, self-hostable via Docker Compose, also offered as hosted SaaS at ai-visibility.ivannikov.pro.

## High-level diagram

```
┌──────────────────────────────────────────────────────────────────────┐
│                  ai-visibility.ivannikov.pro (Next.js 16 SSR)               │
│                                                                      │
│  Landing /    →    paste URL, click Audit                            │
│  /audit/[id]   →   display score + breakdown + gaps + recommendations│
│  /my/audits   →    user dashboard (auth required)                    │
│  /methodology →    public docs (mirrors ai-readiness-audit)           │
│                                                                      │
│  ⚠️ ITSELF SSR — passes E1 gate (no-JS content visible)              │
└────────────────────────┬─────────────────────────────────────────────┘
                         │ fetch
                         ▼
┌──────────────────────────────────────────────────────────────────────┐
│           api.ai-visibility.ivannikov.pro (Fastify 5, internal :4001)       │
│                                                                      │
│  POST   /audit              → start audit (returns id immediately)   │
│  GET    /audit/:id          → result (poll until status=complete)    │
│  POST   /auth/magic-link    → email magic link (Auth.js)             │
│  GET    /my/audits          → user's audit history                   │
│  POST   /perplexity/check   → run Perplexity prompts batch (Pro)     │
│                                                                      │
│  Rate limits:                                                        │
│    Unauth: 10 audits/IP/hour                                         │
│    Auth Free: 5 audits/month                                         │
│    Pro: unlimited                                                    │
└────────┬─────────────────────────────────────┬──────────────────────┘
         │                                     │
         ▼                                     ▼
  ┌─────────────────┐                ┌──────────────────────┐
  │  MongoDB         │                │  Redis (BullMQ)       │
  │  Collections:    │                │  Queues:              │
  │  - audits        │                │  - audit-jobs         │
  │  - users         │                │  - perplexity-jobs    │
  │  - subscriptions │                │  - tracking-cron      │
  │  - tracking_runs │                │                       │
  └─────────────────┘                └──────────────────────┘

         ▲                                     ▲
         │                                     │
┌────────┴─────────────────────────────────────┴──────────────────────┐
│              audit-engine (TypeScript package)                       │
│                                                                      │
│  Pure functions consuming URL → producing AuditResult.               │
│  Used by:                                                            │
│    - Fastify routes (synchronous for small audits)                   │
│    - BullMQ workers (async for batches / scheduled)                  │
│                                                                      │
│  Per-criterion modules:                                              │
│    criteria/a-discovery.ts     (A1–A4)                              │
│    criteria/b-per-page.ts       (B1–B5)                             │
│    criteria/c-api-spec.ts       (C1–C6)                             │
│    criteria/d-content.ts        (D1–D7)                             │
│    criteria/e-hygiene.ts        (E1–E4)                             │
│    criteria/f-ranking.ts        (F1–F6 — answer-first, tables,...)  │
│                                                                      │
│  Fetchers:                                                           │
│    ua-rotator.ts → spoof GPTBot, ClaudeBot, PerplexityBot, etc.     │
│                                                                      │
│  Returns:                                                            │
│    { score: 85, breakdown: {A:18,B:22,...}, gaps:[...], recs:[...] }│
└──────────────────────────────────────────────────────────────────────┘
```

## Deployment

Single `docker-compose.yml` on studio-prod (Worldstream NL):

```yaml
services:
  tracker-web:
    image: ghcr.io/ivannikov-pro/ai-visibility-tracker-web:latest
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.tracker-web.rule=Host(`ai-visibility.ivannikov.pro`)"
      - "traefik.http.routers.tracker-web.tls.certresolver=le"

  tracker-api:
    image: ghcr.io/ivannikov-pro/ai-visibility-tracker-api:latest
    environment:
      - MONGO_URI=mongodb://mongo:27017/tracker
      - REDIS_URL=redis://redis:6379
      - PPLX_API_KEY=${PPLX_API_KEY}
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.tracker-api.rule=Host(`ai-visibility.ivannikov.pro`) && PathPrefix(`/api`)"
      - "traefik.http.routers.tracker-api.tls.certresolver=le"

  mongo:
    image: mongo:7
    volumes:
      - /srv/data/tracker-mongo:/data/db
    labels:
      - "traefik.enable=false"

  redis:
    image: redis:7-alpine
    volumes:
      - /srv/runtime/tracker-redis:/data
    labels:
      - "traefik.enable=false"
```

## Data flow: single audit

1. User enters URL on `ai-visibility.ivannikov.pro`.
2. Frontend POSTs to `/api/audit` with `{ url }`.
3. API:
   - Validates URL with Zod.
   - Generates `auditId` (ulid).
   - Pushes job to Redis BullMQ `audit-jobs`.
   - Returns `{ auditId, status: "queued" }`.
4. Worker picks job, runs `auditEngine.runAudit(url)`:
   - Fetches `/`, `/llms.txt`, `/llms-full.txt`, `/robots.txt`, `/sitemap.xml`, sample inner pages.
   - Uses cheerio to parse HTML for schema.org / OG / canonical.
   - Computes scores per criterion (A1–F6).
   - Generates gaps list + prioritised recommendations.
5. Worker writes result to MongoDB `audits` collection: `{ _id, url, score, breakdown, gaps, recommendations, completedAt }`.
6. Frontend polls `GET /api/audit/:id` until `status: "complete"`.
7. Renders results page (SSR for SEO if shared link).

## Data flow: scheduled tracking (Pro)

1. User subscribes a domain in dashboard.
2. BullMQ cron job (weekly) fires for each subscribed domain.
3. Worker runs full audit + Perplexity prompt batch (if Pro tier).
4. Stores `tracking_runs` row: `{ userId, domain, score, prevScore, delta, ts }`.
5. If `delta < -5` → Telegram alert via existing `@ivannikovProBot` infrastructure (admin notify + user notify if Telegram-linked).

## Audit engine internals

Each criterion is a pure function:

```typescript
type CriterionFn = (ctx: AuditContext) => Promise<CriterionResult>;

interface AuditContext {
  url: string;
  rootHtml: string;       // GET / with GPTBot UA
  llmsTxt: string | null; // GET /llms.txt
  robots: string | null;  // GET /robots.txt
  sitemap: string | null; // GET /sitemap.xml
  innerPages: PageSample[]; // 3 random inner pages parsed
  network: NetworkMeta;   // statusCodes, latencies, headers
}

interface CriterionResult {
  id: string;       // "A1"
  name: string;     // "llms.txt with H1"
  points: number;   // pts earned
  maxPoints: number; // max possible
  status: "pass" | "partial" | "fail";
  evidence: string; // human-readable
  recommendation?: string; // if fail/partial
}
```

Composition:

```typescript
async function runAudit(url: string): Promise<AuditResult> {
  const ctx = await buildContext(url);
  const allCriteria = [
    a1_llmsTxt, a2_llmsFullTxt, a3_robotsAiPolicy, a4_sitemap,
    b1_mdMirrors, b2_jsonLd, b3_canonical, b4_lastModified, b5_openGraph,
    c1_openApi, /* ... */
    d1_curl, /* ... */
    e1_noJs, /* ... */
    f1_answerFirst, f2_headerRule, f3_tables, f4_citationHooks, f5_subQuery, f6_recency,
  ];
  const results = await Promise.all(allCriteria.map(fn => fn(ctx)));
  return scoreAndRank(results);
}
```

## E1 self-compliance

The tracker itself MUST pass its own audit (E1 + everything else). Means:
- Next.js with SSR (not SSG since we have user data, but for landing — SSG is fine)
- No client-only rendered key content
- `/llms.txt`, `/llms-full.txt`, `/robots.txt`, `/sitemap.xml` all present
- JSON-LD Person/Organization/SoftwareApplication on landing
- Per-page `.md` mirrors (mirror of /methodology and /about)

We eat our own dogfood. **If we don't pass our own audit, we have no credibility.**

## Security & privacy

- No PII collection beyond email (for auth).
- All audit data publicly viewable per-audit URL (UX choice — link sharing).
- Private audits available in Pro tier.
- No user content stored beyond URL → we audit, we don't crawl deep.
- GDPR-friendly: email deletion + audit history wipe via account settings.
- EU AI Act prep: track "AI-generated content" disclosure on our own outputs.

## Open questions

See [strategy/products/ai-visibility-tracker.md § Open questions](../../strategy/products/ai-visibility-tracker.md#open-questions).
