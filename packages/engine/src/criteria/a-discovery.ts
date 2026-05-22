import type { CriterionFn, CriterionResult } from "../types.js";

/**
 * A1 — `/llms.txt` present and parseable per the proposed llms.txt spec.
 * Spec: https://llmstxt.org/ — root H1 + paragraph + optional H2 sections with link lists.
 */
export const a1LlmsTxt: CriterionFn = (ctx) => {
	const max = 6;
	if (!ctx.llmsTxt) {
		return result({ id: "A1", points: 0, max, status: "fail", evidence: "GET /llms.txt → 404 / missing.", rec: "Generate a /llms.txt at the site root per https://llmstxt.org/ — start with H1 (site/product name), one-paragraph description, then H2 sections grouping the most important resources." });
	}
	const lines = ctx.llmsTxt.split(/\r?\n/);
	const hasH1 = lines.some((l) => /^#\s+\S/.test(l));
	const hasSection = lines.some((l) => /^##\s+\S/.test(l));
	const hasLink = lines.some((l) => /\[[^\]]+\]\(https?:[^)]+\)/.test(l));
	const bytes = Buffer.byteLength(ctx.llmsTxt, "utf-8");

	if (hasH1 && hasSection && hasLink && bytes >= 200) {
		return result({ id: "A1", points: max, max, status: "pass", evidence: `Present, ${lines.length} lines, ${bytes} bytes, valid H1 + sections + links.` });
	}
	const missing: string[] = [];
	if (!hasH1) missing.push("H1 title");
	if (!hasSection) missing.push("H2 sections");
	if (!hasLink) missing.push("link list");
	const points = hasH1 ? 3 : 1;
	return result({ id: "A1", points, max, status: "partial", evidence: `Present but malformed (${lines.length} lines). Missing: ${missing.join(", ")}.`, rec: "Restructure per https://llmstxt.org/: # Title → description → ## Sections with link lists." });
};

/**
 * A2 — `/llms-full.txt` present. Full concatenated content for LLMs that cannot crawl.
 */
export const a2LlmsFullTxt: CriterionFn = (ctx) => {
	const max = 5;
	if (!ctx.llmsFullTxt) {
		return result({ id: "A2", points: 0, max, status: "fail", evidence: "GET /llms-full.txt → 404 / missing.", rec: "Generate /llms-full.txt at site root: concatenated markdown of all canonical content, so an LLM with one request can ingest the whole site." });
	}
	const bytes = Buffer.byteLength(ctx.llmsFullTxt, "utf-8");
	if (bytes < 1024) {
		return result({ id: "A2", points: 2, max, status: "partial", evidence: `Present but only ${bytes} bytes — likely incomplete.`, rec: "Expand /llms-full.txt to include all major content pages, not just an index." });
	}
	return result({ id: "A2", points: max, max, status: "pass", evidence: `Present, ${bytes} bytes (${(bytes / 1024).toFixed(1)} KB).` });
};

/**
 * A3 — robots.txt declares an explicit AI policy.
 * Looks for explicit Allow/Disallow rules for known LLM crawlers; presence (positive or negative)
 * is what matters — silence on AI bots is the failure mode.
 */
export const a3RobotsAiPolicy: CriterionFn = (ctx) => {
	const max = 4;
	if (!ctx.robotsTxt) {
		return result({ id: "A3", points: 0, max, status: "fail", evidence: "GET /robots.txt → 404 / missing.", rec: "Add /robots.txt with explicit User-agent entries for GPTBot, ClaudeBot, PerplexityBot, Google-Extended, CCBot. Allow or Disallow — but be explicit." });
	}
	const knownBots = ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "CCBot", "Bytespider"];
	const found = knownBots.filter((bot) => new RegExp(`User-agent:\\s*${bot}\\b`, "i").test(ctx.robotsTxt ?? ""));
	if (found.length >= 3) {
		return result({ id: "A3", points: max, max, status: "pass", evidence: `robots.txt declares policy for: ${found.join(", ")}.` });
	}
	if (found.length >= 1) {
		return result({ id: "A3", points: 2, max, status: "partial", evidence: `robots.txt mentions only: ${found.join(", ")}. Other bots fall through to User-agent: *.`, rec: `Add explicit entries for: ${knownBots.filter((b) => !found.includes(b)).join(", ")}.` });
	}
	return result({ id: "A3", points: 0, max, status: "fail", evidence: "robots.txt present but contains no explicit AI-crawler policy.", rec: `Add User-agent entries for: ${knownBots.join(", ")}.` });
};

/** A4 — sitemap.xml present and non-trivial. */
export const a4Sitemap: CriterionFn = (ctx) => {
	const max = 3;
	if (!ctx.sitemapXml) {
		return result({ id: "A4", points: 0, max, status: "fail", evidence: "GET /sitemap.xml → 404 / missing.", rec: "Generate /sitemap.xml with all indexable URLs. Most static site generators (Next.js, Astro, Hugo) emit one with a single config flag." });
	}
	const urlCount = (ctx.sitemapXml.match(/<loc>/gi) ?? []).length;
	if (urlCount === 0) {
		return result({ id: "A4", points: 0, max, status: "fail", evidence: "sitemap.xml present but contains 0 <loc> entries.", rec: "Regenerate sitemap.xml — the current file is empty or malformed." });
	}
	if (urlCount < 5) {
		return result({ id: "A4", points: 1, max, status: "partial", evidence: `sitemap.xml has only ${String(urlCount)} URLs.`, rec: "Ensure sitemap.xml lists every indexable page, including blog posts, docs, and product pages." });
	}
	return result({ id: "A4", points: max, max, status: "pass", evidence: `sitemap.xml lists ${String(urlCount)} URLs.` });
};

function result(args: { id: string; points: number; max: number; status: CriterionResult["status"]; evidence: string; rec?: string }): CriterionResult {
	const names: Record<string, string> = {
		A1: "/llms.txt present and parseable",
		A2: "/llms-full.txt present",
		A3: "robots.txt declares AI crawler policy",
		A4: "sitemap.xml present and non-trivial",
	};
	const base = {
		id: args.id,
		category: "A" as const,
		name: names[args.id] ?? args.id,
		points: args.points,
		maxPoints: args.max,
		status: args.status,
		evidence: args.evidence,
	};
	return args.rec !== undefined ? { ...base, recommendation: args.rec } : base;
}
