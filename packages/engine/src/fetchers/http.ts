import { DEFAULT_USER_AGENT } from "./ua-rotator.js";

export interface FetchResult {
	url: string;
	finalUrl: string;
	status: number;
	body: string;
	headers: Record<string, string>;
}

export interface FetchOptions {
	userAgent?: string;
	timeoutMs?: number;
}

const MAX_BYTES = 1024 * 1024;

/**
 * Fetches a URL with sane defaults: GPTBot UA, follow redirects, 15s timeout, 1 MB body cap.
 * Never throws on HTTP errors — returns the response with `status` set. Throws on network errors.
 */
export async function fetchUrl(url: string, opts: FetchOptions = {}): Promise<FetchResult> {
	const userAgent = opts.userAgent ?? DEFAULT_USER_AGENT;
	const timeoutMs = opts.timeoutMs ?? 15000;

	const controller = new AbortController();
	const timeout = setTimeout(() => { controller.abort(); }, timeoutMs);

	try {
		const response = await fetch(url, {
			method: "GET",
			redirect: "follow",
			headers: {
				"user-agent": userAgent,
				accept: "text/html,application/xhtml+xml,application/xml,text/plain;q=0.9,*/*;q=0.8",
				"accept-language": "en;q=0.9",
			},
			signal: controller.signal,
		});

		const headers: Record<string, string> = {};
		response.headers.forEach((value, key) => {
			headers[key.toLowerCase()] = value;
		});

		const body = await readCappedText(response);

		return {
			url,
			finalUrl: response.url,
			status: response.status,
			body,
			headers,
		};
	} finally {
		clearTimeout(timeout);
	}
}

/**
 * Reads at most MAX_BYTES from the response body. Truncation is silent — for audit purposes
 * we only need the head of the document to find llms.txt-like artifacts and meta tags.
 */
async function readCappedText(response: Awaited<ReturnType<typeof fetch>>): Promise<string> {
	if (!response.body) return "";
	const reader = response.body.getReader();
	const chunks: Uint8Array[] = [];
	let total = 0;
	try {
		while (total < MAX_BYTES) {
			const { done, value } = await reader.read();
			if (done) break;
			if (!value) continue;
			if (total + value.byteLength > MAX_BYTES) {
				chunks.push(value.subarray(0, MAX_BYTES - total));
				total = MAX_BYTES;
				break;
			}
			chunks.push(value);
			total += value.byteLength;
		}
	} finally {
		await reader.cancel().catch(() => { /* ignore */ });
	}
	const merged = new Uint8Array(total);
	let offset = 0;
	for (const chunk of chunks) {
		merged.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return new TextDecoder("utf-8", { fatal: false }).decode(merged);
}

/**
 * Fetches a URL but returns `null` on 4xx/5xx. Used for the optional discovery files
 * (llms.txt, robots.txt, sitemap.xml) where absence is meaningful, not an error.
 */
export async function fetchOptional(url: string, opts: FetchOptions = {}): Promise<FetchResult | null> {
	try {
		const result = await fetchUrl(url, opts);
		if (result.status >= 400) {
			return null;
		}
		return result;
	} catch {
		return null;
	}
}
