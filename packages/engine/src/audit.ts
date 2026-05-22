import { buildAuditContext } from "./context.js";
import { ALL_CRITERIA } from "./criteria/index.js";
import { scoreAudit } from "./scoring.js";
import type { AuditOptions, AuditResult, CriterionResult } from "./types.js";

export const ENGINE_VERSION = "0.0.1";

/**
 * Runs the AVT audit on a single URL. Pure function: fetches the public surface,
 * applies every criterion, scores, returns. No persistence, no side effects beyond
 * outbound HTTP — safe to call from a CLI, a hosted API, a worker, a test.
 */
export async function audit(url: string, opts: AuditOptions = {}): Promise<AuditResult> {
	const startedAt = new Date();
	const ctx = await buildAuditContext(url, opts);

	const criteria: CriterionResult[] = [];
	for (const fn of ALL_CRITERIA) {
		criteria.push(await fn(ctx));
	}

	const scored = scoreAudit(criteria);
	const completedAt = new Date();

	return {
		url: ctx.url,
		finalUrl: ctx.finalUrl,
		startedAt: startedAt.toISOString(),
		completedAt: completedAt.toISOString(),
		durationMs: completedAt.getTime() - startedAt.getTime(),
		score: scored.score,
		maxScore: scored.maxScore,
		tier: scored.tier,
		e1Gate: scored.e1Gate,
		reliability: scored.reliability,
		breakdown: scored.breakdown,
		criteria,
		engineVersion: ENGINE_VERSION,
	};
}
