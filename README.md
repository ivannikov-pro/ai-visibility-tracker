# ai-visibility-tracker

> **Open-source AI visibility & readiness tracker.** Score any website 0–125 on 32 criteria (6 categories) for citability by ChatGPT, Claude, Perplexity, Google AI Overview. Self-host or use hosted version at [ai-visibility.ivannikov.pro](https://ai-visibility.ivannikov.pro). MIT.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![status](https://img.shields.io/badge/status-pre--MVP-orange)](ROADMAP.md)
[![hosted at](https://img.shields.io/badge/hosted-ai-visibility.ivannikov.pro-black)](https://ai-visibility.ivannikov.pro)

## Status

**Pre-MVP / scaffold phase** (May 2026). Methodology stable, code in development. Star to follow progress.

Hosted version reserved at `ai-visibility.ivannikov.pro` — currently a coming-soon landing. MVP1 ship target: 2–3 weeks.

## What it does (planned)

1. **Instant audit**: paste URL → 30-second AI-readiness score with 26+6 criteria breakdown.
2. **Gap analysis**: concrete fix recommendations prioritised by impact.
3. **Tracking**: weekly automated checks for paying users, alerts on score drop.
4. **Perplexity API integration**: synthetic prompt testing to measure actual AI visibility.
5. **Self-hostable**: full Docker Compose stack — `git clone && docker compose up -d`.

## Why this exists

In 2025–2026 discovery shifted from Google to AI agents (ChatGPT, Claude, Perplexity, Google AIO). B2B SaaS sites that aren't optimised for LLM consumption lose visibility every quarter.

Existing commercial solutions are expensive ($299–$5000/month) and closed-source. Open-source alternatives are narrow (API-only, repo-only, missing entity authority). **This project closes that gap** — full-stack open-source visibility tracker for the LLM era.

## How it relates to `ai-readiness-audit`

[`ai-readiness-audit`](https://github.com/ivannikov-pro/ai-readiness-audit) is the **methodology** — markdown checklists, bash CLI, prompts, examples. MIT-licensed open methodology.

`ai-visibility-tracker` is the **product** — hosted Web UI + automated tracking + dashboard + Perplexity integration, all built on top of the methodology.

Think of it as: `audit` = open standard; `tracker` = reference implementation.

## Tech stack (planned MVP1)

- **Frontend**: Next.js 16 (App Router, React 19, SSR — we ourselves pass E1 gate)
- **Backend**: Fastify 5 + Zod 4
- **DB**: MongoDB
- **Cache / queue**: Redis (BullMQ for cron tracking, MVP2+)
- **Audit engine**: Node TypeScript port of [`ai-readiness-audit/scripts/check-ai-readiness.sh`](https://github.com/ivannikov-pro/ai-readiness-audit/blob/main/scripts/check-ai-readiness.sh)
- **Auth**: Auth.js v5 (email magic link)
- **Deploy**: Docker Compose + Traefik + GHCR

## Quick start (TBD when MVP1 ships)

```bash
# Self-host (planned)
git clone https://github.com/ivannikov-pro/ai-visibility-tracker.git
cd ai-visibility-tracker
cp .env.example .env
# fill MONGO_URL, REDIS_URL, RESEND_API_KEY (optional), PPLX_API_KEY (optional)
docker compose up -d
# UI at http://localhost:3000
# API at http://localhost:4000
```

## Methodology (open)

Full audit framework documented in companion repo: [`ai-readiness-audit`](https://github.com/ivannikov-pro/ai-readiness-audit).

**6 categories, 32 criteria, 125 points max**:

| Category | Points | Items |
|---|---|---|
| A. Discovery | 18 | llms.txt, llms-full.txt, robots.txt AI policy, sitemap |
| B. Per-page artifacts | 22 | .md mirrors, JSON-LD, canonical, lastmod, OpenGraph |
| C. API spec | 25 | OpenAPI, examples, SDK refs, versioning |
| D. Content | 20 | curl examples, error docs, glossary, code samples |
| E. Hygiene | 15 | no-JS access, stable URLs, AI policy |
| F. Ranking Signals (NEW v0.2) | 25 | answer-first, 100-200 rule, tables (2.5x), citation hooks, sub-queries, recency |

**E1 gate**: content must be visible without JavaScript — LLM crawlers don't render JS. SPAs fail this catastrophically.

## Pricing tiers (planned)

| Tier | Price | Features |
|---|---|---|
| Self-Host | Free (MIT) | Full source, run on your infra |
| Free Hosted | $0/мо | 5 audits/mo, public history, no Perplexity |
| Pro | $49/мо | Unlimited audits, weekly tracking, 50 Perplexity prompts/mo, Telegram alerts |
| Studio | $149/мо | + 200 Perplexity prompts, 3 sites, white-label PDF |
| Implementation | $8K–$15K one-time | We fix everything for you |

## License

MIT — see [LICENSE](./LICENSE).

## Built by

[Aleksandr Ivannikov](https://github.com/an-ivannikov) / [IVANNIKOV.PRO](https://ivannikov.pro) — premium engineering studio for AI-era product teams.

Need someone to actually run the audit and implement fixes? → [ivannikov.pro/services/ai-optimisation](https://ivannikov.pro/en/services/ai-optimisation)
