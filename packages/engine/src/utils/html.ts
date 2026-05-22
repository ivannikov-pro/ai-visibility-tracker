import { load, type CheerioAPI } from "cheerio";

export function parseHtml(html: string): CheerioAPI {
	return load(html);
}

/**
 * Returns the text content of the body without inline scripts/styles. Used to estimate
 * how much content is visible to a non-JS crawler — a proxy for the E1 gate.
 */
export function getVisibleText(html: string): string {
	const $ = parseHtml(html);
	$("script, style, noscript, template").remove();
	return $("body").text().replace(/\s+/g, " ").trim();
}

/**
 * Extracts JSON-LD scripts as parsed objects. Each `<script type="application/ld+json">`
 * may contain an object, an array of objects, or a graph. We flatten all into one array.
 */
export function extractJsonLd(html: string): unknown[] {
	const $ = parseHtml(html);
	const items: unknown[] = [];
	$("script[type='application/ld+json']").each((_, el) => {
		const raw = $(el).contents().text();
		if (!raw.trim()) return;
		try {
			const parsed = JSON.parse(raw) as unknown;
			if (Array.isArray(parsed)) {
				items.push(...parsed);
			} else if (parsed && typeof parsed === "object" && "@graph" in parsed && Array.isArray((parsed as { "@graph": unknown[] })["@graph"])) {
				items.push(...(parsed as { "@graph": unknown[] })["@graph"]);
			} else {
				items.push(parsed);
			}
		} catch {
			// Invalid JSON-LD — silently skip; counts as absence for scoring purposes.
		}
	});
	return items;
}

export function hasMetaTag($: CheerioAPI, name: string): boolean {
	return $(`meta[name='${name}'], meta[property='${name}']`).length > 0;
}

export function getMetaContent($: CheerioAPI, name: string): string | null {
	const el = $(`meta[name='${name}'], meta[property='${name}']`).first();
	if (el.length === 0) return null;
	const content = el.attr("content");
	return content ?? null;
}
