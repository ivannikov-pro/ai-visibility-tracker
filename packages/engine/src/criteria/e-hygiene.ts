import { getVisibleText } from "../utils/html.js";
import type { CriterionFn, CriterionResult } from "../types.js";

/**
 * E1 — content is visible without JavaScript execution.
 *
 * This is the HARD GATE. LLM crawlers don't execute JS reliably — sites that render content
 * client-side (SPAs without SSR) are functionally invisible to ChatGPT, Claude, Perplexity.
 * A failure here marks the entire audit as UNRELIABLE because every other criterion was
 * measured against an empty / shell document.
 */
export const e1NoJsContent: CriterionFn = (ctx) => {
	const max = 8;
	const text = getVisibleText(ctx.rootHtml);
	const textLength = text.length;
	const wordCount = text.split(/\s+/).filter((w) => w.length > 1).length;

	const html = ctx.rootHtml;
	const looksLikeSpaShell = /<div\s+id=["'](root|app|__next|__nuxt|svelte)["']/i.test(html) && wordCount < 50;

	if (looksLikeSpaShell || wordCount < 30) {
		return result({
			id: "E1",
			points: 0,
			max,
			status: "fail",
			evidence: `Body has only ${String(wordCount)} words of visible text (${String(textLength)} chars) without JS execution. This looks like a SPA shell.`,
			rec: "Switch to SSR or SSG so the initial HTML contains real content. Next.js: use Server Components or `getStaticProps`. Vite SPA: prerender with vite-plugin-ssr or migrate to Astro/Next.",
		});
	}

	if (wordCount < 200) {
		return result({ id: "E1", points: 3, max, status: "partial", evidence: `${String(wordCount)} words visible without JS. Content is present but thin.`, rec: "Move more content into the SSR/SSG output. Landing pages should ship 300+ words of real content (value prop, features, social proof) in the initial HTML." });
	}

	return result({ id: "E1", points: max, max, status: "pass", evidence: `${String(wordCount)} words of content visible without JS execution.` });
};

/** E4 — final response served over HTTPS. */
export const e4Https: CriterionFn = (ctx) => {
	const max = 3;
	const u = new URL(ctx.finalUrl);
	if (u.protocol === "https:") {
		return result({ id: "E4", points: max, max, status: "pass", evidence: "Final response served over HTTPS." });
	}
	return result({ id: "E4", points: 0, max, status: "fail", evidence: `Final URL uses ${u.protocol}.`, rec: "Migrate to HTTPS with a valid certificate. Use Let's Encrypt via Caddy / Traefik / Cloudflare — there is no free-tier obstacle in 2026." });
};

function result(args: { id: string; points: number; max: number; status: CriterionResult["status"]; evidence: string; rec?: string }): CriterionResult {
	const names: Record<string, string> = {
		E1: "Content visible without JavaScript (HARD GATE)",
		E4: "HTTPS",
	};
	const base = {
		id: args.id,
		category: "E" as const,
		name: names[args.id] ?? args.id,
		points: args.points,
		maxPoints: args.max,
		status: args.status,
		evidence: args.evidence,
	};
	return args.rec !== undefined ? { ...base, recommendation: args.rec } : base;
}
