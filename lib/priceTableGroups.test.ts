import { expect, it } from 'vitest';

import { priceTableFixture, rowFixture } from '@/components/admin/__fixtures__/priceTables';
import { priceTableGroups } from '@/lib/priceTableGroups';

it('puts the products without sizes first, and sizes from small to big', () => {
    expect(priceTableGroups(priceTableFixture().rows).map(({ product }) => product)).toEqual([
        'INVITATION',
        'QR',
        'WISHBOOK',
        'QR_WISHBOOK',
        'FEED',
        'ALL',
    ]);
    const combined = [rowFixture('INVITATION_QR_BOOK'), rowFixture('INVITATION_BOOK'), rowFixture('INVITATION_QR'), ...priceTableFixture().rows];
    expect(priceTableGroups(combined).map(({ product }) => product)).toEqual([
        'INVITATION',
        'QR',
        'WISHBOOK',
        'QR_WISHBOOK',
        'INVITATION_QR',
        'INVITATION_BOOK',
        'INVITATION_QR_BOOK',
        'FEED',
        'ALL',
    ]);
    const [feed] = priceTableGroups([rowFixture('FEED', { guests: 1_000 }), rowFixture('FEED', { guests: 200 })]);
    expect(feed.rows.map((row) => row.guests)).toEqual([200, 1_000]);
});
