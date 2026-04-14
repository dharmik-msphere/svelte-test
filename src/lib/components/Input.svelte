<!--
  Input.svelte
  ═════════════════════════════════════════════════════════════════════════════
  Svelte port of dharmik-dev/src/components/input/index.tsx

  ── React → Svelte Translation ───────────────────────────────────────────────
  React controlled input:         Svelte equivalent:
  ─────────────────────────────   ────────────────────────────────────────────
  value={searchQuery}             bind:value={searchQuery}   (two-way binding)
  onChange={(e) => setQ(...)}     oninput={(e) => ...}       (or use bind:value)

  In React, inputs are "controlled" — you manually wire value+onChange.
  In Svelte, bind:value does BOTH directions automatically: when the
  variable changes → the input updates, and when user types → variable updates.

  ── Props ────────────────────────────────────────────────────────────────────
  label       → optional label text above the input
  placeholder → hint text inside the input
  value       → controlled value (two-way via bind:value in the parent)
  oninput     → raw input event handler
  icon        → optional icon name (we use a Unicode symbol here)
  error       → optional error message shown below the input
-->

<script lang="ts">
	// $props() receives all attributes the parent passes in.
	// In the parent you'd write: <Input label="Search" bind:value={q} />
	let {
		label = '',
		placeholder = '',
		value = $bindable(''), // $bindable() allows parent to do bind:value={x}
		oninput,
		icon = '',
		error = '',
		id = '',
		class: extraClass = '',
		...restProps
	}: {
		label?: string;
		placeholder?: string;
		value?: string;
		oninput?: (e: Event) => void;
		icon?: string;
		error?: string;
		id?: string;
		class?: string;
		[key: string]: unknown;
	} = $props();

	// Generate a unique ID if none is passed (so <label for="..."> works)
	// In React this was: const inputId = id ?? React.useId()
	// Svelte doesn't have useId() — we use Math.random() for a simple approach
	const inputId = id || `input-${Math.random().toString(36).slice(2, 9)}`;
</script>

<div class="input-wrapper {extraClass}">
	<!-- Conditional rendering: {#if condition} ... {/if} replaces React's {label && <label>} -->
	{#if label}
		<label for={inputId} class="input-label">{label}</label>
	{/if}

	<div class="input-field-wrap" class:has-icon={!!icon}>
		{#if icon}
			<!-- Simple icon display using text character -->
			<span class="input-icon" aria-hidden="true">{icon}</span>
		{/if}

		<!--
      bind:value={value} → two-way binding: variable↔input stay in sync
      This replaces React's: value={value} onChange={(e) => setValue(e.target.value)}

      {oninput} → shorthand for oninput={oninput}
      {...restProps} → spread any extra HTML input attributes (type, min, max, etc.)
    -->
		<input
			id={inputId}
			class="input-field"
			{placeholder}
			bind:value
			{oninput}
			{...restProps}
		/>
	</div>

	{#if error}
		<p class="input-error">{error}</p>
	{/if}
</div>

<style>
	.input-wrapper {
		display: flex;
		flex-direction: column;
		gap: 4px;
		width: 100%;
	}

	.input-label {
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #6b7280;
	}

	.input-field-wrap {
		position: relative;
		display: flex;
		align-items: center;
	}

	.input-icon {
		position: absolute;
		left: 10px;
		font-size: 16px;
		color: #9ca3af;
		pointer-events: none;
		user-select: none;
	}

	.input-field {
		width: 100%;
		height: 40px;
		padding: 0 12px;
		font-size: 14px;
		font-family: inherit;
		color: #111827;
		background: #fff;
		border: 1px solid #d1d5db;
		border-radius: 6px;
		outline: none;
		transition: border-color 0.15s, box-shadow 0.15s;
		box-sizing: border-box;
	}

	/* When icon is present, push input text to the right */
	.has-icon .input-field {
		padding-left: 34px;
	}

	.input-field::placeholder {
		color: #9ca3af;
	}

	.input-field:focus {
		border-color: #6366f1;
		box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
	}

	.input-error {
		font-size: 12px;
		color: #ef4444;
		margin: 0;
	}
</style>
