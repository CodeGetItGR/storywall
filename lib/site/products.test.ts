import { describe, expect, it } from 'vitest';

import { parseSiteProduct, planProduct, SITE_PRODUCTS } from '@/lib/site/products';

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

    it('takes the product the server names over what the plan contains', () => {
        expect(planProduct({ moduleKeys: ['posts'], product: 'ALL' })).toBe('ALL');
    });

    it.each(['INVITATION_QR', 'INVITATION_BOOK', 'INVITATION_QR_BOOK'])('knows the combination %s by the name the server gives it', (product) => {
        expect(planProduct({ moduleKeys: ['save_my_date', 'gallery', 'wishbook'], product })).toBe(product);
    });

    it('works it out from the modules when the server names none, or one the app does not know', () => {
        expect(planProduct({ moduleKeys: ['posts'], product: null })).toBe('FEED');
        expect(planProduct({ moduleKeys: ['gallery'], product: 'VIDEO' })).toBe('QR');
    });
});

describe('parseSiteProduct', () => {
    it('reads a link value in upper or lower case and ignores anything else', () => {
        expect(parseSiteProduct('qr_wishbook')).toBe('QR_WISHBOOK');
        expect(parseSiteProduct(' ALL ')).toBe('ALL');
        expect(parseSiteProduct('cake')).toBeNull();
        expect(parseSiteProduct(null)).toBeNull();
    });
});
