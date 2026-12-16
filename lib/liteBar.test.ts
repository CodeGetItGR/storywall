import { describe, expect, it } from 'vitest';

import { liteBarLayout, liteExtraActions, liteMenuSlot, liteModulePageOf } from '@/lib/liteBar';

const host = { isHost: true, guestCodeActive: true, canDownload: true, canUpgrade: true };

describe('liteBarLayout', () => {
    it('gives a one-page plan Home, the QR code in the centre, Share and the StoryWall logo', () => {
        expect(liteBarLayout({ ...host, pages: ['wishbook'] })).toEqual({
            left: 'home',
            middle: 'qr',
            right: 'share',
            end: 'upgrade',
            sheetActions: [],
        });
    });

    it("puts the Bundle's pages either side of the QR code", () => {
        expect(liteBarLayout({ ...host, pages: ['gallery', 'wishbook'] })).toEqual({
            left: 'gallery',
            middle: 'qr',
            right: 'wishbook',
            end: 'upgrade',
            sheetActions: [],
        });
    });

    it('keeps ☰ with Download and the Bundle\'s Share for a host who cannot upgrade', () => {
        expect(liteBarLayout({ ...host, canUpgrade: false, pages: ['gallery', 'wishbook'] })).toMatchObject({
            end: 'menu',
            sheetActions: ['download', 'share'],
        });
        expect(liteBarLayout({ ...host, canUpgrade: false, pages: ['wishbook'] }).sheetActions).toEqual(['download']);
    });

    it('keeps the centre button on the QR settings and leaves out Share while the guest code is off', () => {
        const onePage = liteBarLayout({ ...host, guestCodeActive: false, pages: ['gallery'] });
        expect(onePage.middle).toBe('qrSettings');
        expect(onePage.right).toBeNull();
    });

    it('gives a non-host no QR code, no logo and no actions', () => {
        expect(liteBarLayout({ ...host, isHost: false, pages: ['gallery', 'wishbook'] })).toEqual({
            left: 'gallery',
            middle: null,
            right: 'wishbook',
            end: 'menu',
            sheetActions: [],
        });
    });
});

describe('liteExtraActions', () => {
    it('is Download when there is something, plus Share on the Bundle with the code on', () => {
        expect(liteExtraActions({ bundle: true, hasCode: true, canDownload: true })).toEqual(['download', 'share']);
        expect(liteExtraActions({ bundle: false, hasCode: true, canDownload: true })).toEqual(['download']);
        expect(liteExtraActions({ bundle: true, hasCode: false, canDownload: false })).toEqual([]);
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
