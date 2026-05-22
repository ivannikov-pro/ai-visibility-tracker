import { fetchOptional, fetchUrl } from "./fetchers/http.js";
import type { AuditContext, AuditOptions, PageSample } from "./types.js";

/**
 * Builds the AuditContext for a target URL: fetches the root, llms.txt, llms-full.txt,
 * robots.txt, sitemap.xml, and a sample of inner pages. Everything that is optional
 * returns null on failure; the root fetch throws on network error.
 */
export async function buildAuditContext(rawUrl: string, opts: AuditOptions = {}): Promise<AuditContext> {
	const normalized = normalizeUrl(rawUrl);
	const origin = new URL(normalized).origin;

	const root = await fetchUrl(normalized, opts);

	const [llmsTxt, llmsFullTxt, robotsTxt, sitemapXml] = await Promise.all([
		fetchOptional(`${origin}/llms.txt`, opts),
		fetchOptional(`${origin}/llms-full.txt`, opts),
		fetchOptional(`${origin}/robots.txt`, opts),
		fetchOptional(`${origin}/sitemap.xml`, opts),
	]);

	const innerPages = await sampleInnerPages({
		sitemapXml: sitemapXml?.body ?? null,
		origin,
		excludeUrls: new Set([normalized, root.finalUrl]),
		limit: opts.innerPageSamples ?? 3,
		fetchOpts: opts,
	});

	return {
		url: normalized,
		finalUrl: root.finalUrl,
		rootHtml: root.body,
		rootStatus: root.status,
		rootHeaders: root.headers,
		llmsTxt: llmsTxt?.body ?? null,
		llmsFullTxt: llmsFullTxt?.body ?? null,
		robotsTxt: robotsTxt?.body ?? null,
		sitemapXml: sitemapXml?.body ?? null,
		innerPages,
	};
}

function normalizeUrl(raw: string): string {
	const trimmed = raw.trim();
	const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
	const parsed = new URL(withScheme);
	if (parsed.pathname === "") {
		parsed.pathname = "/";
	}
	return parsed.toString();
}

interface SampleInput {
	sitemapXml: string | null;
	origin: string;
	excludeUrls: Set<string>;
	limit: number;
	fetchOpts: AuditOptions;
}

async function sampleInnerPages(input: SampleInput): Promise<PageSample[]> {
	if (!input.sitemapXml || input.limit <= 0) return [];

	const urls = extractSitemapUrls(input.sitemapXml)
		.filter((u) => u.startsWith(input.origin))
		.filter((u) => !input.excludeUrls.has(u))
		.slice(0, input.limit);

	const fetched = await Promise.all(
		urls.map(async (url) => {
			const resp = await fetchOptional(url, input.fetchOpts);
			if (!resp) return null;
			return {
				url: resp.finalUrl,
				html: resp.body,
				status: resp.status,
				contentType: resp.headers["content-type"] ?? null,
			} satisfies PageSample;
		}),
	);

	return fetched.filter((p): p is PageSample => p !== null);
}

function extractSitemapUrls(xml: string): string[] {
	const matches = xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi);
	const urls: string[] = [];
	for (const match of matches) {
		const url = match[1];
		if (typeof url === "string") {
			urls.push(url);
		}
	}
	return urls;
}
