<!--
  Dropdown.svelte
  ═════════════════════════════════════════════════════════════════════════════
  Svelte port of dharmik-dev/src/components/dropdown/index.tsx

  ── Key Svelte Concept: {#each} ──────────────────────────────────────────────
  Instead of React's .map():
    React:   options.map(opt => <option key={opt.value}>{opt.label}</option>)
    Svelte:  {#each options as opt (opt.value)}
               <option value={opt.value}>{opt.label}</option>
             {/each}

  The (opt.value) part is the key — same as React's key={} prop.

  ── Props ────────────────────────────────────────────────────────────────────
  label     → optional label text above the select
  options   → array of { value: string, label: string }
  value     → currently selected value
  onchange  → callback(newValue: string) — note: lowercase 'onchange' in Svelte 5
  placeholder → optional disabled first option (e.g. "Select one...")
-->

<script lang="ts">
	export interface DropdownOption {
		value: string;
		label: string;
	}

	let {
		label = '',
		options = [] as DropdownOption[],
		value = $bindable(''),
		onchange,
		placeholder = '',
		id = '',
		class: extraClass = '',
		...restProps
	}: {
		label?: string;
		options?: DropdownOption[];
		value?: string;
		onchange?: (value: string) => void;
		placeholder?: string;
		id?: string;
		class?: string;
		[key: string]: unknown;
	} = $props();

	const selectId = id || `dropdown-${Math.random().toString(36).slice(2, 9)}`;

	// Handle native change event and expose the new value string to the parent.
	// React equivalent: onChange={(e) => onChange?.(e.target.value)}
	function handleChange(e: Event) {
		const val = (e.target as HTMLSelectElement).value;
		value = val; // update the bound value
		onchange?.(val); // fire the callback
	}
</script>

<div class="dropdown-wrapper {extraClass}">
	{#if label}
		<label for={selectId} class="dropdown-label">{label}</label>
	{/if}

	<div class="dropdown-field-wrap">
		<!--
      The <select> element is native HTML.
      value={value}         → reflects currently selected value
      onchange={handleChange} → fires our handler on selection change
    -->
		<select id={selectId} class="dropdown-field" {value} onchange={handleChange} {...restProps}>
			{#if placeholder}
				<!-- A disabled option acts as a placeholder -->
				<option value="" disabled selected={!value}>{placeholder}</option>
			{/if}

			<!--
        {#each options as opt (opt.value)} iterates the array.
        (opt.value) is the unique KEY — same as key={opt.value} in React.
        Without a key, Svelte can't efficiently diff the DOM on updates.
      -->
			{#each options as opt (opt.value)}
				<option value={opt.value}>{opt.label}</option>
			{/each}
		</select>

		<!-- Custom chevron icon (▾) so we can style the arrow ourselves -->
		<span class="dropdown-chevron" aria-hidden="true">▾</span>
	</div>
</div>

<style>
	.dropdown-wrapper {
		display: flex;
		flex-direction: column;
		gap: 4px;
		width: 100%;
	}

	.dropdown-label {
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #6b7280;
	}

	.dropdown-field-wrap {
		position: relative;
	}

	.dropdown-field {
		width: 100%;
		height: 40px;
		padding: 0 32px 0 12px; /* right padding for the chevron */
		font-size: 14px;
		font-family: inherit;
		color: #111827;
		background: #fff;
		border: 1px solid #d1d5db;
		border-radius: 6px;
		outline: none;
		appearance: none; /* hide native OS arrow */
		cursor: pointer;
		transition: border-color 0.15s, box-shadow 0.15s;
		box-sizing: border-box;
	}

	.dropdown-field:focus {
		border-color: #6366f1;
		box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
	}

	.dropdown-chevron {
		position: absolute;
		right: 10px;
		top: 50%;
		transform: translateY(-50%);
		font-size: 14px;
		color: #9ca3af;
		pointer-events: none;
		user-select: none;
	}
</style>
