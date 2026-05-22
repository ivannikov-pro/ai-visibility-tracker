import type { AuditResult } from "@ivannikov-pro/avt-engine";

export function renderJson(result: AuditResult): string {
	return `${JSON.stringify(result, null, 2)}\n`;
}
