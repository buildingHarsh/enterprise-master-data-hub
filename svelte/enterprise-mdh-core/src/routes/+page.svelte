<script lang="ts">
	import { onMount } from 'svelte';
	import { api } from '#lib/api.ts';
	import type { ApiError } from '#lib/types.ts';

	let customer = $state({ first_name: '', last_name: '', email: '' });
	let order = $state({ customer_id: '', total_amount: '', status: 'pending' });
	let metric = $state({ metric_name: '', metric_value: '', status: 'pass' });

	let loadingMetrics = $state(false);
	let submitting = $state<'customer' | 'order' | 'metric' | null>(null);

	let dashboardData = $state<Record<string, unknown> | null>(null);
	let dashboardError = $state<ApiError | null>(null);

	let feedback = $state<{
		type: 'success' | 'error';
		title: string;
		detail: string;
		raw?: string;
	} | null>(null);

	let metricEntries = $derived(dashboardData ? Object.entries(dashboardData) : []);

	async function loadDashboard() {
		loadingMetrics = true;
		dashboardError = null;
		const res = await api.getDashboardMetrics();
		if (res.ok) {
			dashboardData = res.data ?? {};
		} else {
			dashboardError = res.error ?? null;
		}
		loadingMetrics = false;
	}

	onMount(() => {
		loadDashboard();
	});

	async function handleCustomerSubmit(e: SubmitEvent) {
		e.preventDefault();
		submitting = 'customer';
		feedback = null;

		const res = await api.createCustomer({
			first_name: customer.first_name.trim(),
			last_name: customer.last_name.trim(),
			email: customer.email.trim()
		});

		if (res.ok) {
			feedback = {
				type: 'success',
				title: `Customer created (HTTP ${res.status})`,
				detail: `${customer.first_name} ${customer.last_name} (${customer.email})`,
				raw: res.data ? JSON.stringify(res.data, null, 2) : undefined
			};
			customer = { first_name: '', last_name: '', email: '' };
			loadDashboard();
		} else {
			feedback = {
				type: 'error',
				title: `Failed (${res.status || 'Network'}) — ${res.error?.method} ${res.error?.url}`,
				detail: res.error?.message || 'Request failed',
				raw: res.error?.rawBody
			};
		}
		submitting = null;
	}

	async function handleOrderSubmit(e: SubmitEvent) {
		e.preventDefault();
		submitting = 'order';
		feedback = null;

		const res = await api.createOrder({
			customer_id: Number(order.customer_id),
			total_amount: Number(order.total_amount),
			status: order.status.trim() || 'pending'
		});

		if (res.ok) {
			feedback = {
				type: 'success',
				title: `Order created (HTTP ${res.status})`,
				detail: `Customer #${order.customer_id} — ₹${order.total_amount} (${order.status || 'pending'})`,
				raw: res.data ? JSON.stringify(res.data, null, 2) : undefined
			};
			order = { customer_id: '', total_amount: '', status: 'pending' };
			loadDashboard();
		} else {
			feedback = {
				type: 'error',
				title: `Failed (${res.status || 'Network'}) — ${res.error?.method} ${res.error?.url}`,
				detail: res.error?.message || 'Request failed',
				raw: res.error?.rawBody
			};
		}
		submitting = null;
	}

	async function handleMetricSubmit(e: SubmitEvent) {
		e.preventDefault();
		submitting = 'metric';
		feedback = null;

		const res = await api.createQualityMetric({
			metric_name: metric.metric_name.trim(),
			metric_value: Number(metric.metric_value),
			status: metric.status.trim() || 'pass'
		});

		if (res.ok) {
			feedback = {
				type: 'success',
				title: `Quality metric recorded (HTTP ${res.status})`,
				detail: `${metric.metric_name}: ${metric.metric_value} (${metric.status || 'pass'})`,
				raw: res.data ? JSON.stringify(res.data, null, 2) : undefined
			};
			metric = { metric_name: '', metric_value: '', status: 'pass' };
			loadDashboard();
		} else {
			feedback = {
				type: 'error',
				title: `Failed (${res.status || 'Network'}) — ${res.error?.method} ${res.error?.url}`,
				detail: res.error?.message || 'Request failed',
				raw: res.error?.rawBody
			};
		}
		submitting = null;
	}
</script>

<header class="header">
	<div class="container header-inner">
		<div>
			<h1>enterprise-mdh-core</h1>
			<p class="subtitle">
				MuleSoft Target: <code>http://localhost:8081</code>
			</p>
		</div>
		<button class="btn-secondary" onclick={loadDashboard} disabled={loadingMetrics}>
			{loadingMetrics ? 'Refreshing...' : 'Refresh Metrics'}
		</button>
	</div>
</header>

<main class="container main-content">
	<section class="section">
		<h2 class="section-title">Dashboard Metrics</h2>

		{#if dashboardError}
			<div class="alert alert-error">
				<div class="alert-header">
					<div>
						<strong>GET /api/v1/dashboard/metrics failed</strong>
						<p>{dashboardError.message}</p>
					</div>
					<button class="btn-small" onclick={loadDashboard}>Retry</button>
				</div>
				<pre class="code-box">{dashboardError.rawBody}</pre>
			</div>
		{:else if loadingMetrics && !dashboardData}
			<p class="muted">Loading metrics...</p>
		{:else if dashboardData}
			{#if metricEntries.length === 0}
				<p class="muted">Connected, but GET /api/v1/dashboard/metrics returned an empty body.</p>
			{:else}
				<div class="metrics-grid">
					{#each metricEntries as [key, value]}
						<div class="card metric-card">
							<span class="metric-label">{key.replaceAll('_', ' ')}</span>
							{#if typeof value === 'object' && value !== null}
								<pre class="metric-json">{JSON.stringify(value, null, 2)}</pre>
							{:else}
								<div class="metric-value">{String(value)}</div>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		{/if}
	</section>

	{#if feedback}
		<div class="alert {feedback.type === 'success' ? 'alert-success' : 'alert-error'}">
			<div class="alert-header">
				<div>
					<strong>{feedback.title}</strong>
					<p>{feedback.detail}</p>
				</div>
				<button class="btn-link" onclick={() => (feedback = null)}>Dismiss</button>
			</div>
			{#if feedback.raw}
				<pre class="code-box">{feedback.raw}</pre>
			{/if}
		</div>
	{/if}

	<section class="forms-grid">
		<form class="card form-card" onsubmit={handleCustomerSubmit}>
			<h3>Create Customer</h3>
			<p class="endpoint">POST /api/v1/customers</p>

			<label>
				<span>First Name (max 50)</span>
				<input type="text" required maxlength="50" bind:value={customer.first_name} placeholder="Aarav" />
			</label>

			<label>
				<span>Last Name (max 50)</span>
				<input type="text" required maxlength="50" bind:value={customer.last_name} placeholder="Sharma" />
			</label>

			<label>
				<span>Email (max 100)</span>
				<input type="email" required maxlength="100" bind:value={customer.email} placeholder="aarav.sharma@example.com" />
			</label>

			<button class="btn-primary" type="submit" disabled={submitting === 'customer'}>
				{submitting === 'customer' ? 'Submitting...' : 'Submit Customer'}
			</button>
		</form>

		<form class="card form-card" onsubmit={handleOrderSubmit}>
			<h3>Create Order</h3>
			<p class="endpoint">POST /api/v1/orders</p>

			<label>
				<span>Customer ID (number)</span>
				<input type="number" required step="1" bind:value={order.customer_id} placeholder="1" />
			</label>

			<label>
				<span>Total Amount (number)</span>
				<input type="number" required step="any" bind:value={order.total_amount} placeholder="1499.50" />
			</label>

			<label>
				<span>Status (max 20)</span>
				<input type="text" maxlength="20" bind:value={order.status} placeholder="pending" />
			</label>

			<button class="btn-primary" type="submit" disabled={submitting === 'order'}>
				{submitting === 'order' ? 'Submitting...' : 'Submit Order'}
			</button>
		</form>

		<form class="card form-card" onsubmit={handleMetricSubmit}>
			<h3>Log Quality Metric</h3>
			<p class="endpoint">POST /api/v1/quality_metrics</p>

			<label>
				<span>Metric Name (max 100)</span>
				<input type="text" required maxlength="100" bind:value={metric.metric_name} placeholder="email_completeness" />
			</label>

			<label>
				<span>Metric Value (number)</span>
				<input type="number" required step="any" bind:value={metric.metric_value} placeholder="99.4" />
			</label>

			<label>
				<span>Status (max 20)</span>
				<input type="text" maxlength="20" bind:value={metric.status} placeholder="pass" />
			</label>

			<button class="btn-primary" type="submit" disabled={submitting === 'metric'}>
				{submitting === 'metric' ? 'Submitting...' : 'Submit Metric'}
			</button>
		</form>
	</section>
</main>

<style>
	.container {
		max-width: 1120px;
		margin: 0 auto;
		padding: 0 20px;
	}

	.header {
		background: #ffffff;
		border-bottom: 1px solid #e5e7eb;
		padding: 16px 0;
	}

	.header-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
	}

	h1 {
		font-size: 1.25rem;
		font-weight: 700;
		color: #0f172a;
	}

	.subtitle {
		font-size: 0.8rem;
		color: #64748b;
		margin-top: 2px;
	}

	code {
		background: #f1f5f9;
		padding: 2px 6px;
		border-radius: 4px;
		font-size: 0.78rem;
		color: #334155;
	}

	.main-content {
		padding-top: 28px;
		padding-bottom: 48px;
		display: flex;
		flex-direction: column;
		gap: 28px;
	}

	.section-title {
		font-size: 0.75rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: #64748b;
		margin-bottom: 12px;
	}

	.muted {
		color: #64748b;
		font-size: 0.9rem;
	}

	.card {
		background: #ffffff;
		border: 1px solid #e5e7eb;
		border-radius: 10px;
		padding: 20px;
		box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
	}

	.metrics-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 16px;
	}

	.metric-label {
		display: block;
		font-size: 0.72rem;
		font-weight: 600;
		text-transform: uppercase;
		color: #64748b;
		margin-bottom: 6px;
	}

	.metric-value {
		font-size: 1.75rem;
		font-weight: 700;
		color: #0f172a;
	}

	.metric-json {
		font-size: 0.75rem;
		color: #334155;
		overflow-x: auto;
	}

	.forms-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
		gap: 20px;
	}

	.form-card {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.form-card h3 {
		font-size: 1rem;
		font-weight: 600;
		color: #0f172a;
	}

	.endpoint {
		font-size: 0.75rem;
		color: #64748b;
		margin-top: -10px;
		margin-bottom: 4px;
		font-family: monospace;
	}

	label {
		display: flex;
		flex-direction: column;
		gap: 5px;
	}

	label span {
		font-size: 0.8rem;
		font-weight: 500;
		color: #334155;
	}

	input {
		width: 100%;
		padding: 9px 12px;
		border: 1px solid #cbd5e1;
		border-radius: 6px;
		font-size: 0.9rem;
		color: #0f172a;
		background: #fff;
	}

	input:focus {
		outline: none;
		border-color: #2563eb;
		box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
	}

	button {
		cursor: pointer;
		font-family: inherit;
	}

	button:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.btn-primary {
		margin-top: 6px;
		padding: 10px 16px;
		background: #0f172a;
		color: #ffffff;
		border: none;
		border-radius: 6px;
		font-size: 0.9rem;
		font-weight: 500;
	}

	.btn-primary:hover:not(:disabled) {
		background: #1e293b;
	}

	.btn-secondary {
		padding: 8px 14px;
		background: #ffffff;
		color: #334155;
		border: 1px solid #cbd5e1;
		border-radius: 6px;
		font-size: 0.85rem;
		font-weight: 500;
	}

	.btn-secondary:hover:not(:disabled) {
		background: #f8fafc;
	}

	.btn-small {
		padding: 5px 10px;
		font-size: 0.78rem;
		background: #fee2e2;
		color: #991b1b;
		border: 1px solid #fecaca;
		border-radius: 5px;
		font-weight: 600;
	}

	.btn-link {
		background: transparent;
		border: none;
		font-size: 0.8rem;
		color: inherit;
		text-decoration: underline;
	}

	.alert {
		border-radius: 8px;
		padding: 16px;
		font-size: 0.88rem;
	}

	.alert-success {
		background: #ecfdf5;
		border: 1px solid #a7f3d0;
		color: #065f46;
	}

	.alert-error {
		background: #fef2f2;
		border: 1px solid #fecaca;
		color: #991b1b;
	}

	.alert-header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 12px;
	}

	.alert-header p {
		margin-top: 3px;
	}

	.code-box {
		margin-top: 10px;
		padding: 10px;
		background: rgba(0, 0, 0, 0.06);
		border-radius: 6px;
		font-size: 0.76rem;
		overflow-x: auto;
	}
</style>