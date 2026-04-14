/**
 * src/lib/products.ts
 *
 * MeiliSearch client — works on BOTH the server and the browser.
 * This is the direct Svelte port of dharmik-dev/src/lib/products/index.ts
 *
 * ─── How this is used in SvelteKit ────────────────────────────────────────
 *   • In +page.server.ts  → called during SSR (server side) on page load
 *   • In +server.ts       → called when browser fetches /table?q=...
 *   • In +page.svelte     → NOT called directly (use the API route instead
 *                           to avoid exposing the MeiliSearch key to the browser)
 * ──────────────────────────────────────────────────────────────────────────
 */

// meilisearch v0.40+ renamed the class from MeiliSearch → Meilisearch (lowercase s)
import { Meilisearch } from 'meilisearch';

// ─── Types ─────────────────────────────────────────────────────────────────
export interface Product {
	Index: string;
	Name: string;
	Description: string;
	Brand: string;
	Category: string;
	Price: string;
	Currency: string;
	Stock: string;
	EAN: string;
	Color: string;
	Size: string;
	Availability: string;
	'Internal ID': string;
	[key: string]: string;
}

export interface ProductsResponse {
	products: Product[];
	totalCount: number;
}

// ─── MeiliSearch Config ────────────────────────────────────────────────────
// Same host/key as dharmik-dev. Change to localhost:7700 if running locally.
const MEILI_HOST = 'http://localhost:7700';
const MEILI_KEY = 'masterKey';

// ─── Fetch Products ────────────────────────────────────────────────────────
/**
 * Fetch a paginated, searchable, filterable list of products.
 *
 * @param page    - 1-based page number
 * @param limit   - number of rows per page (default: 10000)
 * @param query   - full-text search string (default: '' = all docs)
 * @param filter  - MeiliSearch filter string, e.g. "Availability = in_stock"
 * @param start   - optional raw offset (overrides page-based offset)
 */
export async function getProductsData(
	page: number = 1,
	limit: number = 10000,
	query: string = '',
	filter: string = '',
	start?: number
): Promise<ProductsResponse> {
	const client = new Meilisearch({ host: MEILI_HOST, apiKey: MEILI_KEY });

	try {
		// Build search params object
		const searchParams: Record<string, unknown> = { limit };

		if (filter) {
			searchParams.filter = filter;
		}

		// MeiliSearch supports two pagination modes:
		//   1. offset-based (start param) → used for large jumps
		//   2. page-based  (page + hitsPerPage)  → used for normal pagination
		if (start !== undefined) {
			searchParams.offset = start;
		} else {
			searchParams.page = page;
			searchParams.hitsPerPage = limit;
		}

		const searchQuery = (query ?? '').toString().trim();

		const result = await client.index('products').search(searchQuery, searchParams);

		return {
			products: result.hits as unknown as Product[],
			totalCount: result.totalHits ?? result.estimatedTotalHits ?? 0
		};
	} catch (error) {
		console.error('[products.ts] Error fetching from MeiliSearch:', error);
		return { products: [], totalCount: 0 };
	}
}

// ─── Delete Product ────────────────────────────────────────────────────────
/**
 * Delete a single product from the MeiliSearch index by its ID.
 * Returns true on success, false on error.
 */
export async function deleteProductData(id: string): Promise<boolean> {
	const client = new Meilisearch({ host: MEILI_HOST, apiKey: MEILI_KEY });

	try {
		const task = await client.index('products').deleteDocument(id);
		console.log('[products.ts] Delete task submitted, taskUid:', task.taskUid);
		return true;
	} catch (error) {
		console.error('[products.ts] Error deleting product:', error);
		return false;
	}
}
