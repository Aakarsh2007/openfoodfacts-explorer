import { beforeEach, describe, expect, it, vi } from 'vitest';
import { compatSearch } from '#lib/api/search.js';
import { MAX_PRODUCTS_PER_REQUEST } from '#lib/api/bulk-product-details.js';
import { load } from './+page';

vi.mock('#lib/api/search.js', () => ({ compatSearch: vi.fn() }));
vi.mock('#lib/api/product.js', () => ({
	createProductsApi: () => ({ getAttributeGroups: async () => ({ data: [] }) })
}));

describe('search loader pagination', () => {
	function search(params = '') {
		return load({ fetch, url: new URL(`https://example.com/search?q=apple${params}`) } as never);
	}

	beforeEach(() => {
		vi.mocked(compatSearch).mockReset();
		vi.mocked(compatSearch).mockResolvedValue({ data: { hits: [] } } as never);
	});

	it.each(['&page=2.5', '&page=0', '&page_size=3items', '&page_size=-1'])(
		'rejects invalid pagination before searching (%s)',
		async (params) => {
			await expect(search(params)).rejects.toMatchObject({ status: 400 });
			expect(compatSearch).not.toHaveBeenCalled();
		}
	);

	it.each([
		['', 1, 24],
		['&page=2&page_size=50', 2, 50],
		['&page=3&page_size=200', 3, MAX_PRODUCTS_PER_REQUEST]
	])('preserves valid pagination and the request cap (%s)', async (params, page, pageSize) => {
		await search(params);
		expect(compatSearch).toHaveBeenCalledWith(
			fetch,
			expect.objectContaining({ page, page_size: pageSize })
		);
	});
});
