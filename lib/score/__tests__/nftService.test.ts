import {beforeEach, describe, expect, it, vi} from 'vitest';

const {get, unstableCache} = vi.hoisted(() => ({
    get: vi.fn(),
    unstableCache: vi.fn((fn: (...args: any[]) => any, _keys?: string[], _options?: object) => fn),
}));

vi.mock('@signumjs/http', () => ({HttpClientFactory: {createHttpClient: () => ({get})}}));
vi.mock('next/cache', () => ({unstable_cache: unstableCache}));

import {NftService} from '../../../pages/api/score/nftService';

const createService = () => new NftService({hostUrl: 'https://nft.test/', apiKey: 'key'});

describe('NftService', () => {
    beforeEach(() => {
        get.mockReset();
        unstableCache.mockClear();
    });

    it('asks for the count only and returns the total', async () => {
        get.mockResolvedValue({response: {_meta: {totalCount: 73}, data: []}});

        expect(await createService().getNftCountPerAccount('123')).toBe(73);
        expect(get).toHaveBeenCalledWith('api/items?ownerId=123&countOnly=true');
    });

    it('returns 0 if the response has no total', async () => {
        get.mockResolvedValue({response: {}});
        expect(await createService().getNftCountPerAccount('123')).toBe(0);
    });

    it('caches counts for a day', () => {
        createService();
        expect(unstableCache).toHaveBeenCalledWith(
            expect.any(Function), ['nft-count'], {revalidate: 86400}
        );
    });

    it('propagates errors, so that failures are not cached as 0', async () => {
        get.mockRejectedValue(new Error('down'));
        await expect(createService().getNftCountPerAccount('123')).rejects.toThrow('down');
    });
});
