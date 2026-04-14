<!--
  TableRow.svelte
  ═════════════════════════════════════════════════════════════════════════════
  Svelte port of dharmik-dev/src/components/table-row/index.tsx

  ── React → Svelte differences ───────────────────────────────────────────────
  React: columns.map(col => <td key={col}>{rowData[col]}</td>)
  Svelte: {#each columns as col (col)} <td>{rowData[col] ?? '—'}</td> {/each}

  React: <TableRow ...>{children}</TableRow>   (slot via JSX children)
  Svelte: <TableRow ...>{#snippet children()}<td>...</td>{/snippet}</TableRow>
          → or simpler: just put content in the default slot (<slot />)

  ── IMPORTANT: This component is a <tr> ───────────────────────────────────────
  Because it renders a <tr>, it MUST be placed directly inside a <tbody>.
  It cannot wrap itself in a <div> or anything else — that would break HTML table
  structure. This constraint is the same as the React version.

  ── Props ────────────────────────────────────────────────────────────────────
  rowId    → unique identifier for this row (used as a CSS attribute, not a key)
  columns  → array of column names in display order, e.g. ["Name", "Brand", "Price"]
  rowData  → object mapping column name → display value, e.g. { Name: "Shoes", ... }
  children → optional Svelte snippet — renders after the data cells (for action buttons)
-->

<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		rowId,
		columns,
		rowData,
		children,
		class: extraClass = ''
	}: {
		rowId: string;
		columns: string[];
		rowData: Record<string, string>;
		children?: Snippet;
		class?: string;
	} = $props();
</script>

<!--
  This IS the <tr> element — not a div wrapping it.
  data-row-id is a custom HTML attribute for debugging/testing.
  class:extraClass → applies additional classes if passed
-->
<tr data-row-id={rowId} class="table-row {extraClass}">
	<!--
    {#each columns as col (col)}
      col   → the current column name, e.g. "Name"
      (col) → unique key for this iteration (like key={col} in React)

    rowData[col] → looks up the value for this column
    ?? '—'       → fallback if the column is missing from the data
  -->
	{#each columns as col (col)}
		<td class="table-cell">{rowData[col] ?? '—'}</td>
	{/each}

	<!--
    {@render children?.()} renders anything placed between <TableRow>…</TableRow>
    This is how we pass the action buttons column from the parent.
    
    React equivalent: {children}
    Svelte 5 equivalent: {@render children?.()}
    The ?. means "only render if children was actually passed"
  -->
	{@render children?.()}
</tr>

<style>
	.table-row {
		border-bottom: 1px solid #e5e7eb;
		transition: background 0.1s;
	}

	.table-row:hover {
		background: rgba(99, 102, 241, 0.04);
	}

	.table-cell {
		padding: 12px 16px;
		font-size: 13px;
		color: #111827;
		white-space: nowrap;
		vertical-align: middle;
	}
</style>
