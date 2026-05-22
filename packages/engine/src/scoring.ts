import type { AuditTier, CategoryId, CriterionResult } from "./types.js";

export interface ScoredAudit {
	score: number;
	maxScore: number;
	breakdown: Record<CategoryId, { points: number; maxPoints: number }>;
	tier: AuditTier;
	e1Gate: "pass" | "fail";
	reliability: "reliable" | "unreliable";
}

export function scoreAudit(criteria: readonly CriterionResult[]): ScoredAudit {
	const breakdown = emptyBreakdown();
	let total = 0;
	let totalMax = 0;
	for (const c of criteria) {
		breakdown[c.category].points += c.points;
		breakdown[c.category].maxPoints += c.maxPoints;
		total += c.points;
		totalMax += c.maxPoints;
	}
	const e1 = criteria.find((c) => c.id === "E1");
	const e1Gate: "pass" | "fail" = e1 && e1.status !== "fail" ? "pass" : "fail";
	const reliability: "reliable" | "unreliable" = e1Gate === "pass" ? "reliable" : "unreliable";

	return {
		score: total,
		maxScore: totalMax,
		breakdown,
		tier: tierForRatio(totalMax > 0 ? total / totalMax : 0),
		e1Gate,
		reliability,
	};
}

function emptyBreakdown(): Record<CategoryId, { points: number; maxPoints: number }> {
	return {
		A: { points: 0, maxPoints: 0 },
		B: { points: 0, maxPoints: 0 },
		C: { points: 0, maxPoints: 0 },
		D: { points: 0, maxPoints: 0 },
		E: { points: 0, maxPoints: 0 },
		F: { points: 0, maxPoints: 0 },
	};
}

function tierForRatio(ratio: number): AuditTier {
	if (ratio >= 0.75) return "ai-ready";
	if (ratio >= 0.5) return "workable";
	if (ratio >= 0.3) return "significant-gaps";
	return "not-citable";
}
