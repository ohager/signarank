import {Http, HttpClientFactory} from '@signumjs/http';
import {unstable_cache} from 'next/cache';

const NFT_COUNT_TTL_SECONDS = 24 * 60 * 60;

interface Props {
    hostUrl: string;
    apiKey: string;
}

export class NftService {
    private service: Http;

    /**
     * Number of NFTs owned by an account.
     *
     * Cached longer than the score itself: every request is billed on the NFT service,
     * and the count changes far less often than scores get recalculated.
     */
    readonly getNftCountPerAccount: (accountId: string) => Promise<number>;

    constructor({hostUrl, apiKey}: Props) {
        this.service = HttpClientFactory.createHttpClient(hostUrl, {
            headers: {'x-api-key': apiKey},
        })
        this.getNftCountPerAccount = unstable_cache(
            (accountId: string) => this.fetchNftCount(accountId),
            ['nft-count'],
            {revalidate: NFT_COUNT_TTL_SECONDS}
        )
    }

    private async fetchNftCount(accountId: string): Promise<number> {
        const {response} = await this.service.get(`api/items?ownerId=${accountId}&countOnly=true`)
        return response._meta?.totalCount ?? 0;
    }
}
