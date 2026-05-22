# `@ivannikov-pro/avt-engine`

Pure-function AI-visibility & readiness audit engine.

```ts
import { audit } from "@ivannikov-pro/avt-engine";

const result = await audit("https://stripe.com");
console.log(result.score, "/", result.maxScore, "—", result.tier);
```

- No DB. No server. No persistence.
- One `audit(url)` call → one `AuditResult` object.
- All criteria are pure functions consuming the same `AuditContext`.

## What it measures (v0.1)

9 criteria — minimum viable subset of the [`ai-readiness-audit`](https://github.com/ivannikov-pro/ai-readiness-audit) methodology:

| ID | Category | Name |
| --- | --- | --- |
| A1 | Discovery | `/llms.txt` present and parseable |
| A2 | Discovery | `/llms-full.txt` present |
| A3 | Discovery | `robots.txt` declares AI crawler policy |
| A4 | Discovery | `sitemap.xml` present and non-trivial |
| B2 | Per-page | JSON-LD structured data |
| B3 | Per-page | Canonical URL |
| B5 | Per-page | OpenGraph metadata |
| E1 | Hygiene | Content visible without JavaScript (HARD GATE) |
| E4 | Hygiene | HTTPS |

When **E1** fails the entire result is marked `reliability: "unreliable"` — every other criterion was measured against a SPA shell, so the numbers are noise.

Full 32-criterion methodology is in [`ai-readiness-audit`](https://github.com/ivannikov-pro/ai-readiness-audit). Remaining criteria (B1, B4, C1–C6, D1–D7, E2, E3, F1–F6) ship in v0.2.

## API

```ts
import { audit, type AuditResult, type AuditOptions } from "@ivannikov-pro/avt-engine";

const result: AuditResult = await audit("https://example.com", {
  userAgent: "GPTBot",       // default GPTBot UA
  innerPageSamples: 3,        // pages sampled from sitemap.xml
  timeoutMs: 15000,
});
```

The result conforms to `AuditResultSchema` (Zod) — parse downstream to validate.
