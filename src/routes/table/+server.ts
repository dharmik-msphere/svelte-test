/**
 * src/routes/table/+server.ts
 *
 * ── What is this file? ────────────────────────────────────────────────────────
 * This is a SvelteKit API route. It handles HTTP requests sent to /table
 * from the CLIENT (browser), after the initial SSR page load.
 *
 * ── React equivalent ──────────────────────────────────────────────────────────
 * In Next.js this would be: app/table/route.ts
 *   export async function GET(request: Request) {
 *     const { searchParams } = new URL(request.url);
 *     ...
 *   }
 *
 * ── Why do we need this? ──────────────────────────────────────────────────────
 * +page.server.ts runs once on page load (SSR).
 * But when the user:
 *   - Types in the search box
 *   - Changes the row limit
 *   - Clicks next page
 *   - Changes the availability filter
 * …we need to re-fetch data on the CLIENT side.
 *
 * The client can't call getProductsData() directly, because that would
 * expose the MeiliSearch API key and host to the browser!
 *
 * Instead, the browser fetches: GET /table?q=shoes&limit=500&page=2&filter=...
 * This route runs on the server, calls MeiliSearch, and returns JSON.
 *
 * ── URL params ────────────────────────────────────────────────────────────────
 * ?page=1          → page number (default: 1)
 * ?limit=10000     → rows per page (default: 10000)
 * ?q=              → search query (default: '')
 * ?filter=         → MeiliSearch filter string (default: '')
 */

import { json } from '@sveltejs/kit';
import { getProductsData } from '$lib/products';
import type { RequestHandler } from './$types';

// Named export `GET` — SvelteKit calls this for HTTP GET requests to /table
export const GET: RequestHandler = async ({ url }) => {
	// url.searchParams is like new URL(request.url).searchParams in Next.js
	const page   = Number(url.searchParams.get('page')   ?? 1);
	const limit  = Number(url.searchParams.get('limit')  ?? 10000);
	const q      = url.searchParams.get('q')      ?? '';
	const filter = url.searchParams.get('filter') ?? '';

	const result = await getProductsData(page, limit, q, filter);

	// `json()` is SvelteKit's helper — equivalent to NextResponse.json(result)
	// It sets Content-Type: application/json automatically
	return json(result);
};
