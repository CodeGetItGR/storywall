import { describe, expect, it } from 'vitest';

import { liteBarLayout, liteExtraActions, liteMenuSlot, liteModulePageOf } from '@/lib/liteBar';

const host = { isHost: true, guestCodeActive: true, canDownload: true, canUpgrade: true };

describe('liteBarLayout', () => {
    it('gives a one-page plan the StoryWall logo, the QR code, Home in the centre, Share and the account', () => {
        expect(liteBarLayout({ ...host, pages: ['wishbook'] })).toEqual({
            slots: ['upgrade', 'qr', 'home', 'other', 'account'],
            qr: 'qr',
            other: 'share',
            sheetActions: [],
        });
    });

    it("gives the Bundle the same order, with its second page in Share's place", () => {
        expect(liteBarLayout({ ...host, pages: ['gallery', 'wishbook'] })).toEqual({
            slots: ['upgrade', 'qr', 'home', 'other', 'account'],
            qr: 'qr',
            other: 'wishbook',
            sheetActions: [],
        });
    });

    it('puts ☰ beside the account, and Share or the page far left, for a host who cannot upgrade', () => {
        expect(liteBarLayout({ ...host, canUpgrade: false, pages: ['gallery', 'wishbook'] })).toEqual({
            slots: ['other', 'qr', 'home', 'menu', 'account'],
            qr: 'qr',
            other: 'wishbook',
            sheetActions: ['download', 'share'],
        });
        expect(liteBarLayout({ ...host, canUpgrade: false, pages: ['wishbook'] })).toMatchObject({ other: 'share', sheetActions: ['download'] });
    });

    it('sends the QR button to the QR settings and leaves out Share while the guest code is off', () => {
        expect(liteBarLayout({ ...host, guestCodeActive: false, pages: ['gallery'] })).toMatchObject({ qr: 'qrSettings', other: null });
    });

    it('gives a non-host no QR code, no logo and no actions', () => {
        expect(liteBarLayout({ ...host, isHost: false, pages: ['gallery', 'wishbook'] })).toEqual({
            slots: ['other', 'qr', 'home', 'menu', 'account'],
            qr: null,
            other: 'wishbook',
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
