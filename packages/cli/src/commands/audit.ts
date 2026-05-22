import { writeFile } from "node:fs/promises";

import { audit, USER_AGENTS, type AuditOptions, type CrawlerId } from "@ivannikov-pro/avt-engine";
import kleur from "kleur";

import { renderJson } from "../output/json.js";
import { renderMarkdown } from "../output/markdown.js";
import { renderPretty } from "../output/pretty.js";

interface AuditFlags {
	format?: string;
	output?: string;
	ua?: string;
	timeout?: number;
	quiet?: boolean;
}

export async function auditCommand(url: string, flags: AuditFlags): Promise<void> {
	const format = flags.format ?? "pretty";
	const quiet = flags.quiet ?? false;

	const ua = resolveUa(flags.ua ?? "gptbot");
	const opts: AuditOptions = {
		userAgent: ua,
		timeoutMs: flags.timeout ?? 15000,
	};

	if (!quiet) {
		process.stderr.write(kleur.dim(`→ Auditing ${url} (UA: ${flags.ua ?? "gptbot"})...\n`));
	}

	const result = await audit(url, opts);

	const rendered = render(format, result);
	if (flags.output !== undefined) {
		await writeFile(flags.output, rendered, "utf-8");
		if (!quiet) {
			process.stderr.write(kleur.green(`✔ Wrote report to ${flags.output}\n`));
		}
	} else {
		process.stdout.write(rendered);
		if (!rendered.endsWith("\n")) process.stdout.write("\n");
	}

	process.exit(result.reliability === "reliable" && result.score / result.maxScore >= 0.5 ? 0 : 1);
}

function resolveUa(name: string): string {
	const key = name.toLowerCase() as CrawlerId;
	const ua = USER_AGENTS[key] as string | undefined;
	if (!ua) {
		process.stderr.write(kleur.yellow(`Unknown UA '${name}'. Using GPTBot. Known: ${Object.keys(USER_AGENTS).join(", ")}\n`));
		return USER_AGENTS.gptbot;
	}
	return ua;
}

function render(format: string, result: Awaited<ReturnType<typeof audit>>): string {
	switch (format) {
		case "json": return renderJson(result);
		case "markdown": case "md": return renderMarkdown(result);
		case "pretty": default: return renderPretty(result);
	}
}
