# `@ivannikov-pro/avt`

Command-line AI-visibility audit tool. Pure function, no DB, no server.

## Install

```bash
# global
pnpm add -g @ivannikov-pro/avt
# or one-shot
npx @ivannikov-pro/avt audit https://stripe.com
```

## Use

```bash
avt audit https://stripe.com
avt audit https://example.com --format json --output report.json
avt audit https://example.com --format markdown > report.md
avt audit https://example.com --ua claudebot
```

Output goes to stdout. Progress / warnings to stderr.

Exit code:

- `0` — audit completed, score ≥ 50%, E1 gate passed.
- `1` — score < 50% **or** E1 gate failed (audit marked UNRELIABLE).

Suitable for CI gating:

```bash
avt audit https://my-docs.example.com --format json --output last-audit.json || echo "Audit failed — see last-audit.json"
```

## Flags

| Flag | Default | Meaning |
| --- | --- | --- |
| `--format`, `-f` | `pretty` | `pretty` (terminal) / `json` / `markdown` |
| `--output`, `-o` | stdout | Write to file instead |
| `--ua` | `gptbot` | UA: `gptbot` / `claudebot` / `perplexitybot` / `googleExtended` / `bingbot` / `browser` |
| `--timeout` | `15000` | Fetch timeout (ms) |
| `--quiet`, `-q` | false | Suppress progress output (stderr) |

## What it audits (v0.1)

9 criteria from the [`ai-readiness-audit`](https://github.com/ivannikov-pro/ai-readiness-audit) methodology. See [`@ivannikov-pro/avt-engine`](../engine/README.md) for the full list.
