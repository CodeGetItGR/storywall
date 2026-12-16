import { describe, expect, it } from 'vitest';

import { liteBarLayout, liteMenuSlot, liteModulePageOf } from '@/lib/liteBar';

const host = { isHost: true, guestCodeActive: true, canDownload: true, canUpgrade: true };

describe('liteBarLayout', () => {
    it('gives a one-page plan its page, the QR code in the centre and Share on the right', () => {
        expect(liteBarLayout({ ...host, pages: ['wishbook'] })).toEqual({
            left: 'wishbook',
            middle: 'qr',
            right: 'share',
            sheetActions: ['download', 'upgrade'],
        });
    });

    it("puts the Bundle's pages either side of the QR code and moves Share into ☰", () => {
        expect(liteBarLayout({ ...host, pages: ['gallery', 'wishbook'] })).toEqual({
            left: 'gallery',
            middle: 'qr',
            right: 'wishbook',
            sheetActions: ['download', 'share', 'upgrade'],
        });
    });

    it('keeps the centre button on the QR settings and leaves out Share while the guest code is off', () => {
        const oneP = liteBarLayout({ ...host, guestCodeActive: false, pages: ['gallery'] });
        expect(oneP.middle).toBe('qrSettings');
        expect(oneP.right).toBeNull();
        expect(liteBarLayout({ ...host, guestCodeActive: false, pages: ['gallery', 'wishbook'] }).sheetActions).toEqual(['download', 'upgrade']);
    });

    it('leaves out Download until there is something and Full StoryWall without an upgrade', () => {
        expect(liteBarLayout({ ...host, canDownload: false, canUpgrade: false, pages: ['wishbook'] }).sheetActions).toEqual([]);
    });

    it('gives a non-host no QR code and no actions', () => {
        expect(liteBarLayout({ ...host, isHost: false, pages: ['gallery', 'wishbook'] })).toEqual({
            left: 'gallery',
            middle: null,
            right: 'wishbook',
            sheetActions: [],
        });
    });
});

describe('liteMenuSlot', () => {
    it('is ☰ for two or more rows, the row itself for one, and empty for none', () => {
        expect(liteMenuSlot(['a', 'b'])).toBe('sheet');
        expect(liteMenuSlot(['a'])).toBe('a');
        expect(liteMenuSlot([])).toBeNull();
    });
});

describe('liteModulePageOf', () => {
    it('names the lite page a path is', () => {
        expect(liteModulePageOf('/events/e1/tools/wishbook')).toBe('wishbook');
        expect(liteModulePageOf('/demo/x/tools/gallery/')).toBe('gallery');
        expect(liteModulePageOf('/events/e1/manage')).toBeNull();
        expect(liteModulePageOf('/events/e1/tools/gallery/albums')).toBeNull();
    });
});
