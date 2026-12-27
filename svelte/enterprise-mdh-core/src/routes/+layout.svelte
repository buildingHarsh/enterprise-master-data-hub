<script lang="ts">
	let { children } = $props();
</script>

<div class="app-shell">
	{@render children()}
</div>

<style>
	:global(*) {
		box-sizing: border-box;
		margin: 0;
		padding: 0;
	}

	:global(body) {
		background-color: #f4f6f9;
		color: #111827;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
		line-height: 1.5;
	}

	.app-shell {
		min-height: 100vh;
	}
</style>