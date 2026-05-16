# Roadmap — ai-visibility-tracker

## Phase 0: Reservation + announcement (current)
- [x] Working name fixed: `ai-visibility-tracker`
- [x] Subdomain reserved: `ai-visibility.ivannikov.pro`
- [x] Local scaffold (this directory)
- [ ] GitHub repo created (public, MIT, topics)
- [ ] DNS A-record `ai-visibility.ivannikov.pro` → studio-prod
- [ ] "Coming soon" landing page on subdomain
- [ ] Mention on `ivannikov.pro` homepage as "Free tool we're building"

## Phase 1: Audit engine + API (Week 1)
- [ ] `packages/audit-engine` — port bash script to TypeScript
  - [ ] Criteria A1–A4 (Discovery)
  - [ ] Criteria B1–B5 (Per-page artifacts)
  - [ ] Criteria E1–E4 (Hygiene + E1 gate)
  - [ ] Criteria F1–F6 (Ranking Signals — answer-first, tables, citations)
  - [ ] UA rotation (impersonate GPTBot, ClaudeBot, PerplexityBot)
  - [ ] Vitest unit tests
- [ ] `apps/api` — Fastify endpoints
  - [ ] `POST /audit` — accept URL, run audit, return result
  - [ ] `GET /audit/:id` — cached result lookup
  - [ ] Rate limit 10/IP/hour
  - [ ] CORS for ai-visibility.ivannikov.pro origin
- [ ] MongoDB connection + audit result model
- [ ] Docker images (api + audit-engine bundle)

## Phase 2: Web UI (Week 2)
- [ ] `apps/web` — Next.js 16 SSR
  - [ ] `/` — landing with audit form (input URL → run)
  - [ ] `/audit/[id]` — results page (score, breakdown, gaps, recommendations)
  - [ ] `/methodology` — public methodology page (mirror of ai-readiness-audit checklist)
  - [ ] `/about` — short intro + link to ivannikov.pro
- [ ] SSR for E1 self-compliance
- [ ] Own `/llms.txt`, `/robots.txt`, `/sitemap.xml`
- [ ] Cloudflare Turnstile captcha on form (anti-spam)

## Phase 3: Deploy + go-live (end of Week 2)
- [ ] GH Actions workflow → GHCR images
- [ ] Docker Compose stack on studio-prod (Traefik label routes)
- [ ] TLS via Traefik Let's Encrypt
- [ ] First public audit through hosted UI
- [ ] Sync with `ai-readiness-audit` methodology version (v0.2)

## Phase 4: Auth + history (Week 3)
- [ ] Auth.js v5 magic link (Resend email)
- [ ] `/my/audits` — user dashboard
- [ ] Audit history per user
- [ ] `/my/audits/[id]/compare/[prevId]` — diff view (score progression)

## Phase 5: Perplexity tracking (Week 4)
- [ ] User-supplied Perplexity API key OR shared free-tier (rate-limited)
- [ ] Batch prompt testing endpoint
- [ ] Parse responses for mentions / citations / competitors
- [ ] Store as `ai_visibility_runs` collection
- [ ] Chart on dashboard: AI Visibility Score over time

## Phase 6: Pro tier + billing (Week 5–6)
- [ ] Stripe integration (subscriptions)
- [ ] Pro tier features unlocked:
  - Unlimited audits
  - Weekly automated tracking (BullMQ + Redis)
  - Telegram alerts (use existing bot infra)
  - Export PDF
- [ ] Studio tier (3 sites, more prompts, white-label)

## Phase 7: Launch + outreach (Week 7)
- [ ] HN Show post: "Show HN: Open-source AI visibility tracker"
- [ ] dev.to / Hashnode launch article
- [ ] Twitter / X thread with screenshots
- [ ] Cross-post to /r/SaaS, /r/Entrepreneur
- [ ] Reach out to AI/SEO podcasts for guest spots
- [ ] Track first 100 users, fix bugs

## Future (post-launch)

### Multi-engine tracking
- ChatGPT Search API (when available)
- Google AI Overview scrape (via Semrush/Ahrefs equivalents)
- Claude search (when API public)
- Bing AI Search

### Auto-fix engine
- AI-powered fix suggestions per gap
- Generate `llms.txt`, JSON-LD, schema.org snippets automatically
- One-click "Apply to PR" for GitHub-hosted sites

### Enterprise features
- Team accounts
- SSO (Okta, Google Workspace, GitHub SAML)
- API access for programmatic audits
- White-label deployments

### EU AI Act compliance (Dec 2026)
- Add compliance audit category
- Generate AI Content disclosure templates
- Audit content provenance signals

## How to contribute

Issues and PRs welcome once Phase 1 is shipped.

For now: star to follow progress + open issue with feature requests / methodology suggestions.
