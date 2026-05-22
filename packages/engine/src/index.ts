export { audit, ENGINE_VERSION } from "./audit.js";
export { buildAuditContext } from "./context.js";
export { scoreAudit } from "./scoring.js";
export type { ScoredAudit } from "./scoring.js";
export { ALL_CRITERIA } from "./criteria/index.js";
export { USER_AGENTS, DEFAULT_USER_AGENT } from "./fetchers/ua-rotator.js";
export type { CrawlerId } from "./fetchers/ua-rotator.js";
export {
	AuditResultSchema,
	CriterionResultSchema,
	CategoryIdSchema,
	CriterionStatusSchema,
	AuditTierSchema,
} from "./types.js";
export type {
	AuditResult,
	AuditOptions,
	AuditContext,
	CategoryId,
	CriterionResult,
	CriterionStatus,
	CriterionFn,
	AuditTier,
	PageSample,
} from "./types.js";
