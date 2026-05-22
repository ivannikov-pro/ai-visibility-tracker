import { a1LlmsTxt, a2LlmsFullTxt, a3RobotsAiPolicy, a4Sitemap } from "./a-discovery.js";
import { b2JsonLd, b3Canonical, b5OpenGraph } from "./b-per-page.js";
import { e1NoJsContent, e4Https } from "./e-hygiene.js";

import type { CriterionFn } from "../types.js";

/**
 * v0.1 criteria set — minimum viable slice. Sufficient to produce a meaningful score
 * on a wide variety of sites; remaining criteria (B1, B4, C*, D*, F*) ship in v0.2+.
 *
 * Ordering is the order findings appear in the report.
 */
export const ALL_CRITERIA: readonly CriterionFn[] = [
	a1LlmsTxt,
	a2LlmsFullTxt,
	a3RobotsAiPolicy,
	a4Sitemap,
	b2JsonLd,
	b3Canonical,
	b5OpenGraph,
	e1NoJsContent,
	e4Https,
] as const;

export {
	a1LlmsTxt,
	a2LlmsFullTxt,
	a3RobotsAiPolicy,
	a4Sitemap,
	b2JsonLd,
	b3Canonical,
	b5OpenGraph,
	e1NoJsContent,
	e4Https,
};
