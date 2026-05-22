import { z } from "zod";

export const CategoryIdSchema = z.enum(["A", "B", "C", "D", "E", "F"]);
export type CategoryId = z.infer<typeof CategoryIdSchema>;

export const CriterionStatusSchema = z.enum(["pass", "partial", "fail", "skip"]);
export type CriterionStatus = z.infer<typeof CriterionStatusSchema>;

export const CriterionResultSchema = z.object({
	id: z.string(),
	category: CategoryIdSchema,
	name: z.string(),
	points: z.number().min(0),
	maxPoints: z.number().min(0),
	status: CriterionStatusSchema,
	evidence: z.string(),
	recommendation: z.string().optional(),
});
export type CriterionResult = z.infer<typeof CriterionResultSchema>;

export const AuditTierSchema = z.enum([
	"ai-ready",
	"workable",
	"significant-gaps",
	"not-citable",
]);
export type AuditTier = z.infer<typeof AuditTierSchema>;

export const AuditResultSchema = z.object({
	url: z.string().url(),
	finalUrl: z.string().url(),
	startedAt: z.string(),
	completedAt: z.string(),
	durationMs: z.number(),
	score: z.number(),
	maxScore: z.number(),
	tier: AuditTierSchema,
	e1Gate: z.enum(["pass", "fail"]),
	reliability: z.enum(["reliable", "unreliable"]),
	breakdown: z.record(CategoryIdSchema, z.object({
		points: z.number(),
		maxPoints: z.number(),
	})),
	criteria: z.array(CriterionResultSchema),
	engineVersion: z.string(),
});
export type AuditResult = z.infer<typeof AuditResultSchema>;

export interface PageSample {
	url: string;
	html: string;
	status: number;
	contentType: string | null;
}

export interface AuditContext {
	url: string;
	finalUrl: string;
	rootHtml: string;
	rootStatus: number;
	rootHeaders: Record<string, string>;
	llmsTxt: string | null;
	llmsFullTxt: string | null;
	robotsTxt: string | null;
	sitemapXml: string | null;
	innerPages: PageSample[];
}

export type CriterionFn = (ctx: AuditContext) => Promise<CriterionResult> | CriterionResult;

export interface AuditOptions {
	/** User agent to use for the root fetch. Defaults to GPTBot. */
	userAgent?: string;
	/** How many inner pages to sample from sitemap. Defaults to 3. */
	innerPageSamples?: number;
	/** Fetch timeout in ms. Defaults to 15000. */
	timeoutMs?: number;
}
