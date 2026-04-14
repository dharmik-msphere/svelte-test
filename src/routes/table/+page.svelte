<!--
  src/routes/table/+page.svelte
  ══════════════════════════════════════════════════════════════════════════════
  Main table benchmark page — Svelte port of dharmik-dev/src/app/table-react/page.tsx

  ── File anatomy ──────────────────────────────────────────────────────────────
  Every .svelte file has THREE blocks (all optional):
    1. <script lang="ts">  → reactive logic (like the function body of a React component)
    2. HTML template        → the JSX equivalent, but HTML-first
    3. <style>              → scoped CSS (unique to this component — no leaking!)

  ── Data flow overview ────────────────────────────────────────────────────────
  1. Browser hits /table
  2. +page.server.ts (server) → fetches first 10k rows from MeiliSearch
  3. SvelteKit SSR renders this file with that data — fast first paint!
  4. Svelte "hydrates" — attaches event listeners, makes the page interactive
  5. User types search / changes limit / paginate → browser calls GET /table?...
  6. +server.ts returns new JSON → Svelte updates only the changed DOM nodes

  ── Benchmark instrumentation ─────────────────────────────────────────────────
  React uses:    useLayoutEffect → fires after DOM commit, before paint
  Svelte uses:   tick()          → Promise that resolves after Svelte flushes DOM
  Both then use: requestAnimationFrame → fires just before next browser paint

  Timeline:
    startTime = performance.now()   ← just before setting new products state
    products = newData              ← Svelte schedules DOM update
    await tick()                    ← Svelte has committed all DOM changes
    renderTime = now() - startTime
    requestAnimationFrame(() => {
      interactiveTime = now() - (startTime + renderTime)
      total = renderTime + interactiveTime
    })
-->

<script lang="ts">
	// ── ALL IMPORTS MUST BE AT THE TOP (standard JS module rule) ─────────────
	import { tick, onMount } from 'svelte';
	// tick()    → waits for Svelte to finish updating the DOM (like useLayoutEffect)
	// onMount() → runs once after component mounts in browser (like useEffect([]))

	import Button from '$lib/components/Button.svelte';
	import Input from '$lib/components/Input.svelte';
	import Dropdown from '$lib/components/Dropdown.svelte';
	import TableRow from '$lib/components/TableRow.svelte';
	import BenchmarkPanel, { type BenchmarkMetrics } from '$lib/components/BenchmarkPanel.svelte';
	import type { Product } from '$lib/products';

	// ── Receiving SSR Data ─────────────────────────────────────────────────────
	// In SvelteKit, the `data` prop is automatically injected by the framework.
	// It contains whatever +page.server.ts returned from its `load()` function.
	//
	// React equivalent (Next.js Server Component):
	//   export default async function Page() {
	//     const data = await getProductsData(1, 10000);
	//     return <Table products={data.products} />;
	//   }
	//
	// Svelte equivalent: The load() runs in +page.server.ts and SvelteKit
	// passes the result here as the `data` prop.
	let { data }: { data: { products: Product[]; totalCount: number } } = $props();

	// ── Configuration ──────────────────────────────────────────────────────────
	const COLUMNS = ['Index', 'Name', 'Brand', 'Price', 'Availability'];
	const AVAILABILITY_OPTIONS = [
		{ value: '', label: 'All Statuses' },
		{ value: 'in_stock', label: 'In Stock' },
		{ value: 'limited_stock', label: 'Limited Stock' },
		{ value: 'backorder', label: 'Backorder' },
		{ value: 'discontinued', label: 'Discontinued' },
		{ value: 'out_of_stock', label: 'Out of Stock' },
		{ value: 'pre_order', label: 'Pre-Order' }
	];

	// ── Reactive State ($state) ────────────────────────────────────────────────
	// $state() is Svelte 5's equivalent of React's useState().
	//
	// KEY DIFFERENCE:
	//   React:  const [products, setProducts] = useState([])
	//           → you MUST call setProducts(newVal) to update
	//
	//   Svelte: let products = $state([])
	//           → just assign directly: products = newData   ← triggers reactivity!
	//           → property updates also work: metrics.runs += 1
	let products = $state<Product[]>(data.products);  // seeded from SSR
	let totalCount = $state(data.totalCount);
	let loading = $state(false);
	let page = $state(1);
	let limit = $state(10000);
	let searchQuery = $state('');
	let availability = $state('');

	// Benchmark metrics — one object with multiple fields.
	// Svelte tracks PROPERTY-LEVEL changes: metrics.render = 5 triggers re-render
	// just for the parts that read metrics.render. Very efficient!
	let metrics = $state<BenchmarkMetrics>({
		load: null,
		render: null,
		hydration: null,
		interactive: null,
		total: null,
		rowCount: 10000,
		runs: 0
	});
	let isRunning = $state(false);

	// ── Non-reactive variables (plain let, no $state) ─────────────────────────
	// These are like React's useRef — they hold values across renders without
	// triggering re-renders when mutated. In Svelte you don't need useRef;
	// just use a plain `let` for anything that isn't rendered in the template.
	let startTime = 0;
	let debounceTimer: ReturnType<typeof setTimeout>;

	// ── Derived State ($derived) ───────────────────────────────────────────────
	// $derived() = React's useMemo(). Recalculates automatically when deps change.
	//
	// React: const showingFrom = useMemo(() => (page - 1) * limit + 1, [page, limit])
	// Svelte: let showingFrom = $derived((page - 1) * limit + 1)
	// → Svelte automatically detects that `page` and `limit` are used, and
	//   recalculates showingFrom whenever either changes. No manual dep array!
	let showingFrom = $derived((page - 1) * limit + 1);
	let showingTo = $derived(Math.min(page * limit, totalCount));
	let canPrevious = $derived(page > 1 && !loading);
	let canNext = $derived(page * limit < totalCount && !loading);

	// ── onMount: Page Load Timing ──────────────────────────────────────────────
	// onMount() runs once, after the component is created in the browser.
	// React equivalent: useEffect(() => { ... }, [])  ← empty dependency array
	//
	// WHY onMount and not $effect?
	// $effect() runs on every change of its reactive dependencies.
	// For one-time setup (like reading the Navigation Timing API), onMount is cleaner.
	onMount(() => {
		const capture = () => {
			const [nav] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
			if (nav) {
				// domComplete - startTime = total page load time
				metrics.load = nav.domComplete - nav.startTime;
				// hydration = time from SSR HTML ready → Svelte interactive
				metrics.hydration = performance.now() - nav.domComplete;
				// Initial total includes both load and hydration
				metrics.total = metrics.load + (metrics.hydration || 0);
				metrics.runs = 1;
			}
		};

		if (document.readyState === 'complete') {
			capture();
		} else {
			window.addEventListener('load', capture, { once: true });
		}
	});

	// ── Reactive Effect: Debounced Refetch ($effect) ───────────────────────────
	// $effect() runs whenever ANY $state variable it reads changes.
	// Svelte automatically tracks dependencies — no dep array needed.
	//
	// React equivalent:
	//   useEffect(() => {
	//     const t = setTimeout(() => fetchProducts(page, limit, ...), 300);
	//     return () => clearTimeout(t);  ← cleanup
	//   }, [page, limit, searchQuery, availability]);
	//
	// Svelte: $effect READS page, limit, searchQuery, availability inside the fn.
	// Svelte sees those reads and re-runs the effect when they change.
	// The `return` function is the cleanup — runs before the next effect invocation.
	$effect(() => {
		// Reading these $state variables inside $effect "subscribes" this effect.
		// Svelte will re-run this entire block when any of them change.
		const p = page;
		const l = limit;
		const q = searchQuery;
		const f = availability;

		clearTimeout(debounceTimer);
		debounceTimer = setTimeout(() => {
			fetchProducts(p, l, q, f);
		}, 300);

		return () => clearTimeout(debounceTimer); // cleanup = clear pending timer
	});

	// ── Fetch Products (client-side) ───────────────────────────────────────────
	// This calls our +server.ts API endpoint, which runs server-side and
	// returns JSON results. The browser never talks directly to MeiliSearch.
	async function fetchProducts(p: number, l: number, q: string, f: string) {
		loading = true;

		const filterStr = f ? `Availability = ${f}` : '';

		// Build query string: /table?page=1&limit=10000&q=shoes&filter=...
		const url = new URL('/table', window.location.origin);
		url.searchParams.set('page', String(p));
		url.searchParams.set('limit', String(l));
		url.searchParams.set('q', q);
		url.searchParams.set('filter', filterStr);

		const res = await fetch(url.toString());
		const json = await res.json();

		// ── START the benchmark clock ──────────────────────────────────────────
		// We start AFTER data arrives — we're only measuring how fast Svelte
		// can diff the virtual DOM and patch real DOM for the new rows.
		startTime = performance.now();
		isRunning = true;

		// These direct assignments trigger Svelte's reactivity.
		// Svelte schedules a DOM update (batched, async microtask).
		products = json.products;
		totalCount = json.totalCount;
		loading = false;

		// ── MEASURE after DOM commit ───────────────────────────────────────────
		// await tick() suspends here until Svelte has finished patching the DOM.
		// This is the Svelte equivalent of React's useLayoutEffect callback.
		await tick();
		const afterCommit = performance.now();
		const renderTime = afterCommit - startTime;

		// requestAnimationFrame fires just before the browser repaints.
		// The time between DOM commit and rAF = style recalc + layout = "interactive" phase.
		requestAnimationFrame(() => {
			const afterPaint = performance.now();
			const interactiveTime = afterPaint - afterCommit;

			// Updating $state fields inside rAF — Svelte batches these too.
			metrics.render = renderTime;
			metrics.interactive = interactiveTime;
			// For updates, hydration is 0 because it only happens on initial load
			metrics.hydration = 0;
			// Total reflects only the current run's work
			metrics.total = renderTime + interactiveTime;
			metrics.rowCount = l;
			metrics.runs = metrics.runs + 1;

			isRunning = false;
		});
	}

	// ── Event Handlers ─────────────────────────────────────────────────────────
	function handleClearFilters() {
		// Direct assignments to $state variables trigger reactivity.
		// The $effect above will pick up these changes and schedule a refetch.
		searchQuery = '';
		availability = '';
		page = 1;
	}

	async function handleDelete(id: string) {
		await fetch(`/table/delete?id=${id}`, { method: 'DELETE' });
		fetchProducts(page, limit, searchQuery, availability);
	}
</script>

<!--
  ════════════════════════════════════════════════════════════════════════════
  <svelte:head> = React's <Head> component (Next.js)
  Sets <title> and <meta> tags for SEO. No third-party library needed!
  ════════════════════════════════════════════════════════════════════════════
-->
<svelte:head>
	<title>Table Benchmark — Svelte 5</title>
	<meta
		name="description"
		content="SvelteKit table benchmark — 2M records via MeiliSearch, paginated with 10k rows, fully benchmarked."
	/>
</svelte:head>

<!--
  ════════════════════════════════════════════════════════════════════════════
  HTML TEMPLATE — Svelte syntax quick reference:
    {expression}                  → output a variable value  (like {name} in JSX)
    {#if condition}...{/if}      → conditional rendering     (replaces {cond && <El>})
    {#each arr as item (key)}    → loop with key             (replaces arr.map())
    bind:value={x}                → two-way data binding      (replaces value={x} onChange)
    onclick={fn}                  → event handler (lowercase — NOT onClick like React!)
    class:name={bool}             → toggle a CSS class conditionally
    {#snippet name()}{/snippet}  → named content block       (replaces React's JSX children)
    {@render name?.()}           → render a snippet          (replaces {children} in React)
  ════════════════════════════════════════════════════════════════════════════
-->
<div class="page-container">
	<!-- ── Benchmark Panel ───────────────────────────────────────────────────── -->
	<!--
    Props are passed exactly like React JSX attributes.
    {metrics} is shorthand for metrics={metrics}  (same as in React)
    {isRunning} is shorthand for isRunning={isRunning}
  -->
	<BenchmarkPanel
		trackName="Svelte 5 — Table Benchmark"
		trackDescription="Measures real-time render performance using Svelte 5 Runes ($state, $derived, $effect) and tick() for DOM commit timing. Connected to MeiliSearch with 2M records."
		accentColor="#a78bfa"
		accentBg="rgba(167,139,250,0.08)"
		accentBorder="rgba(167,139,250,0.25)"
		{metrics}
		{isRunning}
		rowCount={limit}
		onRowCountChange={(n) => { limit = n; page = 1; }}
		onRun={() => fetchProducts(page, limit, searchQuery, availability)}
		strategyBadge="Svelte 5 Runes"
	/>

	<!-- ── Page Header ───────────────────────────────────────────────────────── -->
	<header class="page-header">
		<h1 class="page-title">Svelte 5: MeiliSearch Table</h1>
		<p class="page-subtitle">
			Connected to MeiliSearch (port 7700) · {totalCount.toLocaleString()} total records
		</p>
	</header>

	<!-- ── Toolbar ───────────────────────────────────────────────────────────── -->
	<div class="toolbar">
		<!--
      bind:value={searchQuery} = TWO-WAY BINDING:
        1. When `searchQuery` changes in JS → input displays the new value
        2. When user types → `searchQuery` updates automatically in JS
      This replaces React's verbose pattern:
        value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
    -->
		<div class="toolbar-search">
			<Input
				label="Search Products"
				placeholder="Search by name, brand, or category…"
				icon="🔍"
				bind:value={searchQuery}
				oninput={() => { page = 1; }}
			/>
		</div>

		<div class="toolbar-filter">
			<!--
        bind:value here handles the dropdown selection state.
        onchange fires AFTER the binding updates value, so we just reset page.
      -->
			<Dropdown
				label="Availability"
				options={AVAILABILITY_OPTIONS}
				bind:value={availability}
				onchange={() => { page = 1; }}
			/>
		</div>

		<div class="toolbar-clear">
			<Button variant="outline" onclick={handleClearFilters}>Clear Filters</Button>
		</div>
	</div>

	<!-- ── Pagination Bar (top) ──────────────────────────────────────────────── -->
	<div class="pagination-bar">
		<p class="pagination-info">
			<!--
        $derived variables are used exactly like regular variables in the template.
        Svelte knows to re-render this text when showingFrom/showingTo/totalCount change.
      -->
			Showing {showingFrom.toLocaleString()} to {showingTo.toLocaleString()} of {totalCount.toLocaleString()} results
		</p>
		<div class="pagination-buttons">
			<Button variant="outline" size="sm" disabled={!canPrevious} onclick={() => { page -= 1; }}>
				← Previous
			</Button>
			<Button variant="outline" size="sm" disabled={!canNext} onclick={() => { page += 1; }}>
				Next →
			</Button>
		</div>
	</div>

	<!-- ── Data Table ────────────────────────────────────────────────────────── -->
	<div class="table-container">
		<table class="data-table">
			<thead>
				<tr class="thead-row">
					<!--
            {#each COLUMNS as col (col)}
            • COLUMNS is the source array
            • col is the current item variable (like item in arr.map(item => ...))
            • (col) is the unique KEY — Svelte uses this to identify each DOM node
              (same purpose as key={col} in React)

            React: COLUMNS.map(col => <th key={col}>{col}</th>)
            Svelte: {#each COLUMNS as col (col)}<th>{col}</th>{/each}
          -->
					{#each COLUMNS as col (col)}
						<th class="thead-cell">{col}</th>
					{/each}
					<th class="thead-cell thead-right">Actions</th>
				</tr>
			</thead>

			<tbody class="tbody">
				<!-- Loading state -->
				{#if loading}
					<tr class="loading-row">
						<td colspan={COLUMNS.length + 1} class="loading-cell">
							<div class="spinner-container">
								<div class="spinner-ring"></div>
								<span class="loading-text">Loading {limit.toLocaleString()} rows…</span>
							</div>
						</td>
					</tr>
				{/if}

				<!--
          Main data loop.
          
          React equivalent:
            products.map((prod) => (
              <TableRow key={prod.Index} rowId={prod.Index} columns={COLUMNS} rowData={prod}>
                <td className="action-cell">
                  <Button onClick={() => handleDelete(prod.Index)}>Delete</Button>
                </td>
              </TableRow>
            ))

          Svelte equivalent:
            {#each products as prod (prod.Index)}
              <TableRow rowId={prod.Index} columns={COLUMNS} rowData={prod}>
                {#snippet children()}          ← this is how you pass "slot content"
                  <td class="action-cell">
                    <Button onclick={...}>Delete</Button>
                  </td>
                {/snippet}
              </TableRow>
            {/each}

          ── {#snippet children()} explained ────────────────────────────────
          In React, you pass child JSX between component tags and the component
          reads `props.children`.

          In Svelte 5:"snippets" replace that pattern.
          The parent defines: {#snippet children()}..content..{/snippet}
          The child receives it as a prop and renders it with: {@render children?.()}

          This is exactly what our TableRow.svelte does — it calls {@render children?.()}
          after the data <td> cells, which renders our Delete button column.
        -->
				{#each products as prod (prod.Index)}
					<TableRow rowId={prod.Index} columns={COLUMNS} rowData={prod}>
						{#snippet children()}
							<td class="action-cell">
								<div class="action-buttons">
									<Button
										variant="destructive"
										size="sm"
										onclick={() => handleDelete(prod.Index)}
									>
										Delete
									</Button>
								</div>
							</td>
						{/snippet}
					</TableRow>
				{/each}

				<!-- Empty state — {#if !loading && products.length === 0} = React's conditional render -->
				{#if !loading && products.length === 0}
					<tr>
						<td colspan={COLUMNS.length + 1} class="empty-cell">
							No products found. Try clearing your filters.
						</td>
					</tr>
				{/if}
			</tbody>
		</table>
	</div>

	<!-- ── Pagination Bar (bottom) ───────────────────────────────────────────── -->
	<div class="pagination-bar pagination-bottom">
		<p class="pagination-info">
			Page {page} · {limit.toLocaleString()} rows/page
		</p>
		<div class="pagination-buttons">
			<Button variant="outline" size="sm" disabled={!canPrevious} onclick={() => { page -= 1; }}>
				← Previous
			</Button>
			<Button variant="outline" size="sm" disabled={!canNext} onclick={() => { page += 1; }}>
				Next →
			</Button>
		</div>
	</div>
</div>

<style>
	.page-container {
		max-width: 1400px;
		margin: 0 auto;
		padding: 40px 24px;
		display: flex;
		flex-direction: column;
		gap: 24px;
		font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
	}

	/* ── Header ── */
	.page-header {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.page-title {
		font-size: 28px;
		font-weight: 700;
		letter-spacing: -0.02em;
		color: #111827;
		margin: 0;
	}

	.page-subtitle {
		font-size: 14px;
		color: #6b7280;
		margin: 0;
	}

	/* ── Toolbar ── */
	.toolbar {
		display: grid;
		grid-template-columns: 1fr 200px auto;
		gap: 16px;
		align-items: end;
		background: #fff;
		padding: 16px;
		border-radius: 10px;
		border: 1px solid #e5e7eb;
	}

	.toolbar-search { grid-column: 1; }
	.toolbar-filter { grid-column: 2; }
	.toolbar-clear  { grid-column: 3; padding-top: 20px; }

	@media (max-width: 640px) {
		.toolbar { grid-template-columns: 1fr; }
		.toolbar-search,
		.toolbar-filter,
		.toolbar-clear { grid-column: 1; padding-top: 0; }
	}

	/* ── Pagination bar ── */
	.pagination-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		flex-wrap: wrap;
	}

	.pagination-bottom { margin-top: 4px; }

	.pagination-info {
		font-size: 13px;
		color: #6b7280;
		margin: 0;
	}

	.pagination-buttons { display: flex; gap: 8px; }

	/* ── Table ── */
	.table-container {
		border: 1px solid #e5e7eb;
		border-radius: 10px;
		overflow: auto;
		background: #fff;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
	}

	.data-table {
		width: 100%;
		border-collapse: collapse;
		text-align: left;
	}

	.thead-row {
		background: #f9fafb;
		border-bottom: 1px solid #e5e7eb;
	}

	.thead-cell {
		padding: 12px 16px;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.07em;
		text-transform: uppercase;
		color: #6b7280;
		white-space: nowrap;
	}

	.thead-right { text-align: right; }

	.tbody { position: relative; }

	/* Loading row */
	.loading-cell {
		padding: 80px 0 !important;
	}

	.spinner-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 16px;
	}

	.spinner-ring {
		width: 36px;
		height: 36px;
		border: 3px solid #e5e7eb;
		border-top-color: #6366f1;
		border-radius: 50%;
		animation: spin 0.7s linear infinite;
	}

	.loading-text {
		font-size: 14px;
		color: #9ca3af;
	}

	/* Empty state */
	.empty-cell {
		text-align: center;
		padding: 60px 16px;
		font-size: 14px;
		color: #9ca3af;
	}

	/* Action column */
	.action-cell {
		padding: 10px 16px;
		text-align: right;
		white-space: nowrap;
	}

	.action-buttons {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
	}

	@keyframes spin {
		to { transform: rotate(360deg); }
	}
</style>
