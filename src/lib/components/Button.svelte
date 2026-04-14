<!--
  Button.svelte
  ═════════════════════════════════════════════════════════════════════════════
  Svelte port of dharmik-dev/src/components/button/index.tsx

  ── React → Svelte Translation ───────────────────────────────────────────────
  React:                          Svelte:
  ─────────────────────────────   ────────────────────────────────────────────
  interface ButtonProps {}        interface is inferred from $props() types
  React.forwardRef(...)           bind:this + el on native element
  const Button = ({ ... }) =>    <script> + template in one file
  className="..."                 class="..."
  onClick={fn}                    onclick={fn}  (lowercase in Svelte 5)
  {children}                      {@render children?.()}   (Svelte snippets)

  ── Props ────────────────────────────────────────────────────────────────────
  variant   → "default" | "outline" | "destructive" | "ghost" | "secondary"
  size      → "default" | "sm" | "lg" | "icon"
  disabled  → boolean
  onclick   → function
  class     → extra CSS classes to merge in
  children  → snippet (anything placed BETWEEN <Button>...</Button> tags)
-->

<script lang="ts">
	import type { Snippet } from 'svelte';

	// ── Props ──────────────────────────────────────────────────────────────────
	// In Svelte 5, ALL props come through $props() instead of React's destructured args.
	// This replaces: const Button = ({ variant, size, disabled, onclick, children }) => ...
	let {
		variant = 'default',
		size = 'default',
		disabled = false,
		onclick,
		class: extraClass = '',
		children,
		...restProps // catch-all for any other HTML button attributes (type, id, etc.)
	}: {
		variant?: 'default' | 'outline' | 'destructive' | 'ghost' | 'secondary';
		size?: 'default' | 'sm' | 'lg' | 'icon';
		disabled?: boolean;
		onclick?: (e: MouseEvent) => void;
		class?: string;
		children?: Snippet;
		[key: string]: unknown;
	} = $props();

	// ── Derived classes ────────────────────────────────────────────────────────
	// $derived() is Svelte's equivalent of useMemo().
	// It re-runs automatically when `variant`, `size`, or `extraClass` changes.
	const variantClasses: Record<string, string> = {
		default: 'btn-default',
		outline: 'btn-outline',
		destructive: 'btn-destructive',
		ghost: 'btn-ghost',
		secondary: 'btn-secondary'
	};

	const sizeClasses: Record<string, string> = {
		default: 'btn-size-default',
		sm: 'btn-size-sm',
		lg: 'btn-size-lg',
		icon: 'btn-size-icon'
	};

	// $derived recalculates whenever the inputs (variant, size, extraClass) change
	let classes = $derived(
		['btn', variantClasses[variant] ?? 'btn-default', sizeClasses[size] ?? 'btn-size-default', extraClass]
			.filter(Boolean)
			.join(' ')
	);
</script>

<!--
  The template is the HTML part of this component.
  {classes}     → resolves the derived string above
  {disabled}    → shorthand for disabled={disabled}
  {onclick}     → shorthand for onclick={onclick}
  {...restProps} → spreads any extra attributes passed by parent
  {@render children?.()} → renders whatever is placed between <Button>…</Button>
                           This replaces React's {children}
-->
<button class={classes} {disabled} {onclick} {...restProps}>
	{@render children?.()}
</button>

<style>
	/* Base button — shared by all variants */
	.btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		white-space: nowrap;
		border-radius: 6px;
		font-size: 14px;
		font-weight: 500;
		font-family: inherit;
		cursor: pointer;
		transition:
			background 0.15s,
			color 0.15s,
			border-color 0.15s,
			box-shadow 0.15s;
		border: 1px solid transparent;
		outline: none;
		text-decoration: none;
	}

	.btn:focus-visible {
		box-shadow: 0 0 0 2px var(--color-focus-ring, #6366f1);
	}

	.btn:disabled {
		pointer-events: none;
		opacity: 0.5;
	}

	/* ── Variants ─────────────────────────────────────────────── */
	.btn-default {
		background: #6366f1;
		color: #fff;
		border-color: #6366f1;
	}
	.btn-default:hover:not(:disabled) {
		background: #4f46e5;
	}

	.btn-outline {
		background: transparent;
		color: #374151;
		border-color: #d1d5db;
	}
	.btn-outline:hover:not(:disabled) {
		background: #f3f4f6;
	}

	.btn-destructive {
		background: #ef4444;
		color: #fff;
		border-color: #ef4444;
	}
	.btn-destructive:hover:not(:disabled) {
		background: #dc2626;
	}

	.btn-ghost {
		background: transparent;
		color: #374151;
		border-color: transparent;
	}
	.btn-ghost:hover:not(:disabled) {
		background: #f3f4f6;
	}

	.btn-secondary {
		background: #f3f4f6;
		color: #111827;
		border-color: #e5e7eb;
	}
	.btn-secondary:hover:not(:disabled) {
		background: #e5e7eb;
	}

	/* ── Sizes ────────────────────────────────────────────────── */
	.btn-size-default {
		height: 40px;
		padding: 0 16px;
	}
	.btn-size-sm {
		height: 32px;
		padding: 0 12px;
		font-size: 12px;
		border-radius: 5px;
	}
	.btn-size-lg {
		height: 44px;
		padding: 0 32px;
		font-size: 16px;
	}
	.btn-size-icon {
		height: 40px;
		width: 40px;
		padding: 0;
	}
</style>
