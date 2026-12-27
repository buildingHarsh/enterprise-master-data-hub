export interface CustomerPayload {
	first_name: string;
	last_name: string;
	email: string;
}

export interface OrderPayload {
	customer_id: number;
	total_amount: number;
	status: string;
}

export interface QualityMetricPayload {
	metric_name: string;
	metric_value: number;
	status: string;
}

export interface ApiError {
	message: string;
	rawBody: string;
	url: string;
	method: string;
}

export interface ApiResult<T = unknown> {
	ok: boolean;
	status: number;
	statusText: string;
	data?: T;
	error?: ApiError;
}