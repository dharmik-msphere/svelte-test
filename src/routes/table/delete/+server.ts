/**
 * src/routes/table/delete/+server.ts
 *
 * DELETE /table/delete?id=xxx
 *
 * Called by the client when user clicks the Delete button.
 * Proxies the delete request to MeiliSearch on the server
 * (keeps MeiliSearch credentials off the browser).
 */

import { json } from '@sveltejs/kit';
import { deleteProductData } from '$lib/products';
import type { RequestHandler } from './$types';

export const DELETE: RequestHandler = async ({ url }) => {
	const id = url.searchParams.get('id') ?? '';

	if (!id) {
		return json({ success: false, error: 'Missing id param' }, { status: 400 });
	}

	const success = await deleteProductData(id);
	return json({ success });
};
