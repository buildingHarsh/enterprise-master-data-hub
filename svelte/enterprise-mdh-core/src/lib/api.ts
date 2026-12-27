


import type {
	ApiResult,
	CustomerPayload,
	OrderPayload,
	QualityMetricPayload
} from './types';

const BASE_URL = '';
const TIMEOUT_MS = 8000;

async function request<T>(
	method: 'GET' | 'POST',
	path: string,
	body?: unknown
): Promise<ApiResult<T>> {
	const url = `${BASE_URL}${path}`;
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

	try {
		const res = await fetch(url, {
			method,
			mode: 'cors',
			signal: controller.signal,
			headers: {
				'Content-Type': 'application/json'
			},
			body: body !== undefined ? JSON.stringify(body) : undefined
		});

		const rawBody = await res.text();
		let parsed: T | undefined;

		try {
			parsed = rawBody ? (JSON.parse(rawBody) as T) : undefined;
		} catch {
			parsed = undefined;
		}

		if (!res.ok) {
			const obj = parsed as Record<string, unknown> | undefined;
			const serverMsg =
				obj?.message || obj?.error || obj?.detail || rawBody || res.statusText || 'Request failed';

			return {
				ok: false,
				status: res.status,
				statusText: res.statusText,
				error: {
					message: String(serverMsg),
					rawBody: rawBody || '(empty response body)',
					url,
					method
				}
			};
		}

		return {
			ok: true,
			status: res.status,
			statusText: res.statusText,
			data: parsed ?? ({} as T)
		};
	} catch (err) {
		const isAbort = err instanceof DOMException && err.name === 'AbortError';
		const msg = isAbort
			? `Timed out after ${TIMEOUT_MS}ms`
			: err instanceof Error
				? err.message
				: 'Unknown network error';

		return {
			ok: false,
			status: 0,
			statusText: isAbort ? 'Timeout' : 'Network / CORS Error',
			error: {
				message: `${msg} (${method} ${url}). Open from http://localhost:5173 and check Mule CORS/headers.`,
				rawBody: String(err),
				url,
				method
			}
		};
	} finally {
		clearTimeout(timer);
	}
}

export const api = {
	createCustomer: (payload: CustomerPayload) =>
		request('POST', '/api/v1/customers', payload),

	createOrder: (payload: OrderPayload) =>
		request('POST', '/api/v1/orders', payload),

	createQualityMetric: (payload: QualityMetricPayload) =>
		request('POST', '/api/v1/quality_metrics', payload),

	getDashboardMetrics: () =>
		request<Record<string, unknown>>('GET', '/api/v1/dashboard/metrics')
};