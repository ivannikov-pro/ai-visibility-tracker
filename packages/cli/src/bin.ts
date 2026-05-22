#!/usr/bin/env node
import sade from "sade";

import { auditCommand } from "./commands/audit.js";
import { versionCommand } from "./commands/version.js";

const prog = sade("avt");

prog.version("0.0.1");

prog
	.command("audit <url>")
	.describe("Run an AI-visibility audit on a URL.")
	.option("--format, -f", "Output format: pretty | json | markdown", "pretty")
	.option("--output, -o", "Write to file instead of stdout")
	.option("--ua", "User agent: gptbot | claudebot | perplexitybot | browser", "gptbot")
	.option("--timeout", "Fetch timeout (ms)", 15000)
	.option("--quiet, -q", "Suppress progress output (stderr).", false)
	.example("audit https://stripe.com")
	.example("audit https://example.com --format json --output report.json")
	.example("audit https://example.com --format markdown > report.md")
	.action(auditCommand);

prog
	.command("version")
	.describe("Print CLI and engine version.")
	.action(versionCommand);

prog.parse(process.argv);
