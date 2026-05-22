import { extractJsonLd, getMetaContent, parseHtml } from "../utils/html.js";
import type { CriterionFn, CriterionResult } from "../types.js";

/**
 * B2 — JSON-LD structured data on the root page (and at least one inner page if available).
 * Schema.org JSON-LD is the format LLMs consume most reliably for entity disambiguation.
 */
export const b2JsonLd: CriterionFn = (ctx) => {
	const max = 6;
	const rootItems = extractJsonLd(ctx.rootHtml);
	const innerWithJsonLd = ctx.innerPages.filter((p) => extractJsonLd(p.html).length > 0).length;

	if (rootItems.length === 0) {
		return result({ id: "B2", points: 0, max, status: "fail", evidence: "No JSON-LD found on root page.", rec: "Add Organization and WebSite JSON-LD to the site root. For content pages, add Article / Product / FAQPage as appropriate." });
	}

	const typesFound = new Set<string>();
	for (const item of rootItems) {
		if (typeof item === "object" && item !== null && "@type" in item) {
			const t = (item as { "@type": unknown })["@type"];
			if (typeof t === "string") typesFound.add(t);
			else if (Array.isArray(t)) for (const x of t) if (typeof x === "string") typesFound.add(x);
		}
	}

	const hasOrgOrSite = typesFound.has("Organization") || typesFound.has("WebSite") || typesFound.has("SoftwareApplication") || typesFound.has("Person");
	const innerBonus = ctx.innerPages.length > 0 && innerWithJsonLd === ctx.innerPages.length;

	if (hasOrgOrSite && innerBonus) {
		return result({ id: "B2", points: max, max, status: "pass", evidence: `Root JSON-LD: ${Array.from(typesFound).join(", ")}. All ${String(ctx.innerPages.length)} sampled inner pages also have JSON-LD.` });
	}
	if (hasOrgOrSite) {
		const innerNote = ctx.innerPages.length > 0 ? ` ${String(innerWithJsonLd)}/${String(ctx.innerPages.length)} inner pages have JSON-LD.` : "";
		return result({ id: "B2", points: 4, max, status: "partial", evidence: `Root JSON-LD: ${Array.from(typesFound).join(", ")}.${innerNote}`, rec: "Add JSON-LD to inner pages too (Article, FAQPage, BreadcrumbList) — root-only coverage misses individual-page entity signals." });
	}
	return result({ id: "B2", points: 2, max, status: "partial", evidence: `JSON-LD present but no Organization/WebSite/Person/SoftwareApplication root type (found: ${Array.from(typesFound).join(", ")}).`, rec: "Add Organization or WebSite JSON-LD at the site root so LLMs can identify the brand entity." });
};

/** B3 — canonical URL set on the root page. */
export const b3Canonical: CriterionFn = (ctx) => {
	const max = 3;
	const $ = parseHtml(ctx.rootHtml);
	const canonical = $("link[rel='canonical']").attr("href");
	if (!canonical) {
		return result({ id: "B3", points: 0, max, status: "fail", evidence: "<link rel='canonical'> missing on root page.", rec: "Add <link rel='canonical' href='https://your.domain/'> to every page — prevents AI crawlers from indexing alternate URLs (with query strings, tracking params, etc.) as duplicates." });
	}
	try {
		const u = new URL(canonical, ctx.finalUrl);
		if (u.protocol !== "https:") {
			return result({ id: "B3", points: 1, max, status: "partial", evidence: `Canonical present but not HTTPS: ${canonical}.`, rec: "Use the https:// variant in the canonical URL." });
		}
		return result({ id: "B3", points: max, max, status: "pass", evidence: `Canonical: ${u.toString()}.` });
	} catch {
		return result({ id: "B3", points: 1, max, status: "partial", evidence: `Canonical href is malformed: ${canonical}.`, rec: "Use an absolute https:// URL in <link rel='canonical'>." });
	}
};

/** B5 — OpenGraph metadata present (og:title + og:description + og:image at minimum). */
export const b5OpenGraph: CriterionFn = (ctx) => {
	const max = 3;
	const $ = parseHtml(ctx.rootHtml);
	const title = getMetaContent($, "og:title");
	const desc = getMetaContent($, "og:description");
	const image = getMetaContent($, "og:image");
	const present = [title && "og:title", desc && "og:description", image && "og:image"].filter(Boolean) as string[];
	const missing = ["og:title", "og:description", "og:image"].filter((k) => !present.includes(k));

	if (present.length === 3) {
		return result({ id: "B5", points: max, max, status: "pass", evidence: `og:title + og:description + og:image all present.` });
	}
	if (present.length >= 1) {
		return result({ id: "B5", points: 1, max, status: "partial", evidence: `Found: ${present.join(", ")}.`, rec: `Add missing tags: ${missing.join(", ")}.` });
	}
	return result({ id: "B5", points: 0, max, status: "fail", evidence: "No OpenGraph meta tags found.", rec: "Add og:title, og:description, og:image. Used by social previews and increasingly by LLMs for context cards." });
};

function result(args: { id: string; points: number; max: number; status: CriterionResult["status"]; evidence: string; rec?: string }): CriterionResult {
	const names: Record<string, string> = {
		B2: "JSON-LD structured data",
		B3: "Canonical URL",
		B5: "OpenGraph metadata",
	};
	const base = {
		id: args.id,
		category: "B" as const,
		name: names[args.id] ?? args.id,
		points: args.points,
		maxPoints: args.max,
		status: args.status,
		evidence: args.evidence,
	};
	return args.rec !== undefined ? { ...base, recommendation: args.rec } : base;
}
