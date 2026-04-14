/**
 * src/routes/table/+page.server.ts
 *
 * ── What is this file? ────────────────────────────────────────────────────────
 * This is a SvelteKit "server load" function. It runs ONLY on the server
 * (Node.js), never in the browser. After it runs, SvelteKit:
 *   1. Calls getProductsData() on the server
 *   2. Pre-renders the HTML with the data already baked in (SSR)
 *   3. Sends the fully-formed HTML to the browser
 *   4. The browser gets a fast first paint — no waiting for a fetch
 *
 * ── React equivalent ──────────────────────────────────────────────────────────
 * In Next.js you'd write a Server Component:
 *   export default async function Page() {
 *     const data = await getProductsData(1, 10000);
 *     return <Table data={data} />;
 *   }
 *
 * In SvelteKit:
 *   • The data-fetching logic goes here (in +page.server.ts)
 *   • The returned object becomes the `data` prop in +page.svelte
 *   • +page.svelte is responsible for rendering the HTML
 *
 * ── The `data` flow ───────────────────────────────────────────────────────────
 *   +page.server.ts → returns { products, totalCount }
 *   +page.svelte    → receives it as:  let { data } = $props()
 *                     then uses:  data.products, data.totalCount
 */

import { getProductsData } from '$lib/products';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	// Fetch the first page of 10,000 rows server-side.
	// This data is embedded into the SSR HTML — no client-side fetch needed
	// for the initial page load.
	const { products, totalCount } = await getProductsData(
		1,    // page 1
		10000 // limit — matches the default in the frontend state
	);

	return {
		products,
		totalCount
	};
};
