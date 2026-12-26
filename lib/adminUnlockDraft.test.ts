import { describe, expect, it } from 'vitest';

import { unlockDraftReady } from '@/lib/adminPlanEditor';

const draft = { moduleKey: 'save_my_date', moduleName: 'Save my date', name: 'Invitation', description: '', price: '29', priceCurrency: 'EUR' };

describe('unlockDraftReady', () => {
    it('needs a name, a currency and a price', () => {
        expect(unlockDraftReady(draft)).toBe(true);
        expect(unlockDraftReady({ ...draft, name: ' ' })).toBe(false);
        expect(unlockDraftReady({ ...draft, priceCurrency: '' })).toBe(false);
        expect(unlockDraftReady(null)).toBe(false);
    });

    // An empty price was saved as 0: a public add-on, free for everyone.
    it('refuses an empty, unreadable or negative price, and takes a typed 0', () => {
        expect(unlockDraftReady({ ...draft, price: '' })).toBe(false);
        expect(unlockDraftReady({ ...draft, price: 'abc' })).toBe(false);
        expect(unlockDraftReady({ ...draft, price: '-1' })).toBe(false);
        expect(unlockDraftReady({ ...draft, price: '0' })).toBe(true);
    });
});
