<!--
  BenchmarkPanel.svelte
  ═════════════════════════════════════════════════════════════════════════════
  Svelte port of dharmik-dev/src/components/benchmark-panel/index.tsx

  ── What this component tracks ───────────────────────────────────────────────
  • Page Load   → Navigation Timing API (nav.domComplete - nav.startTime)
  • Render      → Time from "data ready" → Svelte DOM commit (tick())
  • Interactive → requestAnimationFrame after commit → browser paint complete
  • Total       → Render + Interactive

  ── Svelte-specific notes ─────────────────────────────────────────────────────
  Unlike React, this component is purely presentational — it receives metrics
  as props and just displays them. The actual timing instrumentation lives in
  the parent +page.svelte, exactly like the React version.

  ── Props ─────────────────────────────────────────────────────────────────────
  trackName        → Title string, e.g. "Svelte Table Benchmark"
  trackDescription → Subtitle paragraph
  accentColor      → CSS color for highlights
  accentBg         → Translucent background for metric cards
  accentBorder     → Border color for the panel
  metrics          → BenchmarkMetrics object (load/render/hydration/interactive/total)
  isRunning        → boolean — shows spinner while fetch is in progress
  rowCount         → current row limit setting
  onRowCountChange → callback when user changes row count input
  onRun            → callback when "Run Benchmark" button is clicked
  strategyBadge    → optional small tag text, e.g. "Svelte 5 Runes"
-->

<script lang="ts">
	export interface BenchmarkMetrics {
		load: number | null;
		render: number | null;
		hydration: number | null;
		interactive: number | null;
		total: number | null;
		rowCount: number;
		runs: number;
	}

	let {
		trackName,
		trackDescription,
		accentColor = '#a78bfa',
		accentBg = 'rgba(167,139,250,0.08)',
		accentBorder = 'rgba(167,139,250,0.25)',
		metrics,
		isRunning = false,
		rowCount,
		onRowCountChange,
		onRun,
		strategyBadge = ''
	}: {
		trackName: string;
		trackDescription: string;
		accentColor?: string;
		accentBg?: string;
		accentBorder?: string;
		metrics: BenchmarkMetrics;
		isRunning?: boolean;
		rowCount: number;
		onRowCountChange: (n: number) => void;
		onRun: () => void;
		strategyBadge?: string;
	} = $props();

	// $derived() = useMemo() — recalculates when metrics changes
	let hasResults = $derived(metrics.total !== null);

	function fmt(val: number | null): string {
		return val !== null ? val.toFixed(2) : '—';
	}

	function pct(part: number | null): string {
		if (part === null || metrics.total === null || metrics.total === 0) return '—';
		return ((part / metrics.total) * 100).toFixed(0) + '%';
	}

	function handleRowCountInput(e: Event) {
		const raw = Number((e.target as HTMLInputElement).value);
		onRowCountChange(Math.max(10, Math.min(2_000_000, raw)));
	}
</script>

<div
	class="panel"
	style="--accent: {accentColor}; --accent-bg: {accentBg}; --accent-border: {accentBorder};"
>
	<!-- Decorative glow orb top-right -->
	<div class="panel-glow" style="background: radial-gradient(circle, {accentColor}22 0%, transparent 70%);"></div>

	<!-- ── Header ── -->
	<div class="panel-header">
		<div class="panel-title-group">
			<div class="panel-title-row">
				<!-- Status dot: green when done, yellow while running, grey when idle -->
				<span
					class="status-dot"
					class:status-ready={hasResults && !isRunning}
					class:status-running={isRunning}
				></span>
				<span class="panel-eyebrow">⚡ Benchmark Panel</span>
				{#if strategyBadge}
					<span class="strategy-badge">{strategyBadge}</span>
				{/if}
			</div>
			<h2 class="panel-track-name">{trackName}</h2>
			<p class="panel-description">{trackDescription}</p>
		</div>

		<!-- Total time badge (only shown after first run) -->
		{#if hasResults}
			<div class="total-badge" style="background: {accentBg}; border-color: {accentBorder};">
				<div class="total-badge-label" style="color: {accentColor};">Total Time</div>
				<div class="total-badge-value">{fmt(metrics.total)}</div>
				<div class="total-badge-sub">ms · {metrics.rowCount} rows · run #{metrics.runs}</div>
			</div>
		{/if}
	</div>

	<!-- ── Metric Cards ── -->
	<div class="metric-grid">
		{#each [
			{ key: 'load', label: 'Page Load', desc: 'Navigation start → DOM complete (Nav Timing API)', value: metrics.load },
			{ key: 'render', label: 'Render', desc: 'Data ready → Svelte DOM commit (tick())', value: metrics.render },
			{ key: 'hydration', label: 'Hydration', desc: 'SSR HTML → Client interactive (0 = pure CSR)', value: metrics.hydration },
			{ key: 'interactive', label: 'Interactive', desc: 'DOM committed → browser paint (rAF)', value: metrics.interactive }
		] as card (card.key)}
			<div
				class="metric-card"
				style={card.value !== null
					? `background: ${accentBg}; border-color: ${accentColor}40;`
					: 'background: rgba(255,255,255,0.02); border-color: rgba(255,255,255,0.07);'}
			>
				{#if card.value !== null}
					<div class="metric-card-top-bar" style="background: linear-gradient(90deg, {accentColor}, {accentColor}80);"></div>
				{/if}
				<span class="metric-label" style={card.value !== null ? `color: ${accentColor}` : 'color: rgba(255,255,255,0.3)'}>
					{card.label}
				</span>
				<div class="metric-value-row">
					<span class="metric-value" style={card.value !== null ? 'color: #f8fafc' : 'color: rgba(255,255,255,0.12)'}>
						{fmt(card.value)}
					</span>
					{#if card.value !== null}
						<span class="metric-unit">ms</span>
					{/if}
				</div>
				<span class="metric-desc">{card.desc}</span>
			</div>
		{/each}
	</div>

	<!-- ── Controls ── -->
	<div class="controls">
		<!-- Row count input -->
		<div class="row-count-input-wrap">
			<label for="row-count" class="row-count-label">Rows to render:</label>
			<input
				id="row-count"
				type="number"
				min={10}
				max={2000000}
				step={10}
				value={rowCount}
				oninput={handleRowCountInput}
				class="row-count-input"
			/>
		</div>

		<!-- Run button -->
		<button
			class="run-btn"
			onclick={onRun}
			disabled={isRunning}
			style={isRunning
				? 'background: rgba(255,255,255,0.05); border-color: rgba(255,255,255,0.1); color: rgba(255,255,255,0.3); cursor: not-allowed; box-shadow: none;'
				: `background: linear-gradient(135deg, ${accentColor}, ${accentColor}cc); border-color: ${accentColor}; color: #fff; box-shadow: 0 4px 16px ${accentColor}40;`}
		>
			{#if isRunning}
				<span class="spinner"></span>
				Running…
			{:else}
				▶ Run Benchmark
			{/if}
		</button>

		<!-- Percentage breakdown (shown after first run) -->
		{#if hasResults}
			<div class="pct-row">
				{#each [
					{ label: 'Render', value: pct(metrics.render) },
					{ label: 'Hydration', value: pct(metrics.hydration) },
					{ label: 'Paint', value: pct(metrics.interactive) }
				] as p (p.label)}
					<span class="pct-badge">{p.label}: <strong>{p.value}</strong></span>
				{/each}
			</div>
		{/if}
	</div>
</div>

<style>
	/* Panel shell */
	.panel {
		position: relative;
		overflow: hidden;
		background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
		border: 1px solid var(--accent-border);
		border-radius: 20px;
		padding: 28px;
		margin-bottom: 32px;
		box-shadow: 0 0 40px color-mix(in srgb, var(--accent) 10%, transparent), 0 4px 24px rgba(0, 0, 0, 0.4);
		font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
	}

	.panel-glow {
		position: absolute;
		top: -80px;
		right: -80px;
		width: 240px;
		height: 240px;
		border-radius: 50%;
		pointer-events: none;
	}

	/* Header */
	.panel-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 24px;
		flex-wrap: wrap;
	}

	.panel-title-group {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.panel-title-row {
		display: flex;
		align-items: center;
		gap: 10px;
		flex-wrap: wrap;
	}

	.status-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.2);
		flex-shrink: 0;
		transition: background 0.3s, box-shadow 0.3s;
	}

	.status-ready {
		background: var(--accent);
		box-shadow: 0 0 8px var(--accent);
	}

	.status-running {
		background: #fbbf24;
		box-shadow: 0 0 8px #fbbf24;
		animation: pulse 1s infinite;
	}

	.panel-eyebrow {
		font-size: 13px;
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--accent);
	}

	.strategy-badge {
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: rgba(255, 255, 255, 0.5);
		background: rgba(255, 255, 255, 0.07);
		padding: 2px 8px;
		border-radius: 4px;
		border: 1px solid rgba(255, 255, 255, 0.1);
	}

	.panel-track-name {
		font-size: 20px;
		font-weight: 700;
		color: #f8fafc;
		margin: 0;
	}

	.panel-description {
		font-size: 13px;
		color: rgba(255, 255, 255, 0.45);
		margin: 0;
		max-width: 500px;
	}

	/* Total badge */
	.total-badge {
		border: 1px solid;
		border-radius: 12px;
		padding: 12px 20px;
		text-align: center;
		min-width: 120px;
	}

	.total-badge-label {
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		margin-bottom: 4px;
	}

	.total-badge-value {
		font-size: 32px;
		font-weight: 900;
		color: #f8fafc;
		font-variant-numeric: tabular-nums;
		line-height: 1;
	}

	.total-badge-sub {
		font-size: 11px;
		color: rgba(255, 255, 255, 0.45);
		margin-top: 2px;
	}

	/* Metric grid */
	.metric-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
		gap: 12px;
		margin-bottom: 20px;
	}

	.metric-card {
		position: relative;
		overflow: hidden;
		border: 1px solid;
		border-radius: 12px;
		padding: 16px;
		display: flex;
		flex-direction: column;
		gap: 6px;
		transition: all 0.3s ease;
	}

	.metric-card-top-bar {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		height: 2px;
	}

	.metric-label {
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		transition: color 0.3s;
	}

	.metric-value-row {
		display: flex;
		align-items: baseline;
		gap: 4px;
	}

	.metric-value {
		font-size: 28px;
		font-weight: 800;
		font-variant-numeric: tabular-nums;
		line-height: 1;
		transition: color 0.3s;
	}

	.metric-unit {
		font-size: 12px;
		color: rgba(255, 255, 255, 0.5);
		font-weight: 500;
	}

	.metric-desc {
		font-size: 11px;
		color: rgba(255, 255, 255, 0.4);
		line-height: 1.4;
	}

	/* Controls */
	.controls {
		display: flex;
		align-items: center;
		gap: 12px;
		flex-wrap: wrap;
	}

	.row-count-input-wrap {
		display: flex;
		align-items: center;
		gap: 8px;
		background: rgba(255, 255, 255, 0.05);
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 10px;
		padding: 8px 14px;
	}

	.row-count-label {
		font-size: 12px;
		color: rgba(255, 255, 255, 0.5);
		font-weight: 600;
		white-space: nowrap;
	}

	.row-count-input {
		background: transparent;
		border: none;
		outline: none;
		color: #f8fafc;
		font-size: 14px;
		font-weight: 700;
		width: 100px;
		font-variant-numeric: tabular-nums;
	}

	.run-btn {
		display: flex;
		align-items: center;
		gap: 8px;
		border: 1px solid;
		border-radius: 10px;
		padding: 10px 24px;
		font-size: 13px;
		font-weight: 700;
		font-family: inherit;
		letter-spacing: 0.04em;
		cursor: pointer;
		transition: all 0.2s ease;
	}

	.spinner {
		display: inline-block;
		width: 12px;
		height: 12px;
		border: 2px solid rgba(255, 255, 255, 0.2);
		border-top-color: rgba(255, 255, 255, 0.6);
		border-radius: 50%;
		animation: spin 0.7s linear infinite;
	}

	.pct-row {
		display: flex;
		gap: 4px;
		flex-wrap: wrap;
	}

	.pct-badge {
		font-size: 11px;
		color: rgba(255, 255, 255, 0.45);
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 6px;
		padding: 4px 10px;
	}

	.pct-badge strong {
		color: rgba(255, 255, 255, 0.7);
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes pulse {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.4;
		}
	}
</style>
