import { describe, expect, it } from 'vitest';

import { planProduct, SITE_PRODUCTS } from '@/lib/site/products';

describe('planProduct', () => {
    it.each([
        [['posts', 'save_my_date', 'gallery', 'wishbook'], 'ALL'],
        [['posts', 'gallery', 'wishbook'], 'FEED'],
        [['save_my_date'], 'INVITATION'],
        [['gallery', 'wishbook'], 'QR_WISHBOOK'],
        [['gallery'], 'QR'],
        [['wishbook'], 'WISHBOOK'],
    ] as const)('reads %j as %s', (moduleKeys, product) => {
        expect(planProduct({ moduleKeys: [...moduleKeys] })).toBe(product);
        expect(SITE_PRODUCTS).toContain(product);
    });

    it('keeps an invitation that comes with the gallery an invitation', () => {
        expect(planProduct({ moduleKeys: ['gallery', 'save_my_date'] })).toBe('INVITATION');
    });

    it('is null for a plan with none of the products', () => {
        expect(planProduct({ moduleKeys: ['rsvp', 'schedule'] })).toBeNull();
        expect(planProduct({ moduleKeys: [] })).toBeNull();
    });
});
