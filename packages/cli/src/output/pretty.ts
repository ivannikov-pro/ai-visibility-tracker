import type { AuditResult, CategoryId, CriterionStatus } from "@ivannikov-pro/avt-engine";
import kleur from "kleur";

const CATEGORY_LABELS: Record<CategoryId, string> = {
	A: "Discovery",
	B: "Per-page",
	C: "API spec",
	D: "Content",
	E: "Hygiene",
	F: "Ranking",
};

const TIER_LABELS: Record<AuditResult["tier"], string> = {
	"ai-ready": "AI-Ready",
	workable: "Workable",
	"significant-gaps": "Significant gaps",
	"not-citable": "Not citable",
};

export function renderPretty(result: AuditResult): string {
	const pct = result.maxScore === 0 ? 0 : Math.round((result.score / result.maxScore) * 100);
	const out: string[] = [];

	out.push("");
	out.push(kleur.bold().white(`AI Visibility Audit`));
	out.push(kleur.dim(result.url));
	out.push("");

	const scoreColor = pct >= 75 ? kleur.green : pct >= 50 ? kleur.yellow : kleur.red;
	out.push(`  ${kleur.dim("Score:")}      ${scoreColor().bold(`${String(result.score)} / ${String(result.maxScore)}`)} ${kleur.dim(`(${String(pct)}%)`)} — ${kleur.bold(TIER_LABELS[result.tier])}`);
	const e1 = result.e1Gate === "pass" ? kleur.green("PASS") : kleur.red("FAIL — entire audit UNRELIABLE");
	out.push(`  ${kleur.dim("E1 gate:")}    ${e1}`);
	out.push(`  ${kleur.dim("Duration:")}   ${String(result.durationMs)} ms`);
	out.push("");

	out.push(kleur.bold().white("Category breakdown"));
	for (const [id, b] of Object.entries(result.breakdown)) {
		if (b.maxPoints === 0) continue;
		const cPct = b.maxPoints === 0 ? 0 : Math.round((b.points / b.maxPoints) * 100);
		const colored = cPct >= 75 ? kleur.green : cPct >= 50 ? kleur.yellow : kleur.red;
		out.push(`  ${id} ${kleur.dim(`${CATEGORY_LABELS[id as CategoryId].padEnd(10)}`)} ${colored(`${String(b.points)} / ${String(b.maxPoints)}`).padEnd(20)} ${kleur.dim(`(${String(cPct)}%)`)}`);
	}
	out.push("");

	out.push(kleur.bold().white("Findings"));
	for (const c of result.criteria) {
		const icon = iconFor(c.status);
		const colored = colorFor(c.status);
		out.push(`  ${icon} ${colored(c.id)} ${kleur.dim(`(${String(c.points)}/${String(c.maxPoints)})`)} ${c.name}`);
		out.push(`     ${kleur.dim(c.evidence)}`);
		if (c.recommendation !== undefined) {
			out.push(`     ${kleur.dim("→")} ${kleur.cyan(c.recommendation)}`);
		}
		out.push("");
	}

	out.push(kleur.dim("─".repeat(60)));
	out.push(kleur.dim(`Engine: @ivannikov-pro/avt-engine@${result.engineVersion}`));
	out.push(kleur.dim("Methodology: github.com/ivannikov-pro/ai-readiness-audit"));

	return out.join("\n");
}

function iconFor(status: CriterionStatus): string {
	switch (status) {
		case "pass": return kleur.green("✓");
		case "partial": return kleur.yellow("○");
		case "fail": return kleur.red("✗");
		case "skip": return kleur.dim("·");
	}
}

function colorFor(status: CriterionStatus): (s: string) => string {
	switch (status) {
		case "pass": return kleur.green;
		case "partial": return kleur.yellow;
		case "fail": return kleur.red;
		case "skip": return kleur.dim;
	}
}
