# `landing/` — static coming-soon page

> Static page that lives at `https://ai-visibility.ivannikov.pro/` until the hosted dashboard ships.

Single `index.html` + `robots.txt` + `llms.txt` + `sitemap.xml`. No build step.

## Deploy

Any static host. Currently planned: copy to Traefik-routed nginx container on IVANNIKOV.PRO server (`infra/`), then point DNS `ai-visibility.ivannikov.pro` → `185.183.32.22`.

Until then: open `landing/index.html` locally to preview.

## ⚠️ Gotcha — self-audit

The landing intentionally passes our own audit. Run:

```bash
# from repo root
pnpm build
node packages/cli/dist/bin.js audit http://localhost:8080 --ua gptbot
```

(serve `landing/` over `python3 -m http.server 8080` first.)

If the audit reports `<= 50%` — fix the landing before merging. We promise AI-readiness; we have to deliver it ourselves.
