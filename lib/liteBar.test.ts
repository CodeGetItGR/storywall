import { describe, expect, it } from 'vitest';

import { liteBarLayout, liteModulePageOf } from '@/lib/liteBar';

const host = { isHost: true, guestCodeActive: true, canDownload: true, canUpgrade: true };

describe('liteBarLayout', () => {
    it('gives a one-page plan Home, the QR code in the middle and Share on the right', () => {
        expect(liteBarLayout({ ...host, pages: ['wishbook'] })).toEqual({
            left: ['home'],
            middle: 'qr',
            right: 'share',
            sheetActions: ['download', 'upgrade'],
        });
    });

    it("puts the Bundle's two pages in Home's place and moves Share into ☰", () => {
        expect(liteBarLayout({ ...host, pages: ['gallery', 'wishbook'] })).toEqual({
            left: ['gallery', 'wishbook'],
            middle: 'qr',
            right: null,
            sheetActions: ['download', 'share', 'upgrade'],
        });
    });

    it('leaves out the QR code and Share while the guest code is not active', () => {
        const oneP = liteBarLayout({ ...host, guestCodeActive: false, pages: ['gallery'] });
        expect(oneP.middle).toBeNull();
        expect(oneP.right).toBeNull();
        expect(liteBarLayout({ ...host, guestCodeActive: false, pages: ['gallery', 'wishbook'] }).sheetActions).toEqual(['download', 'upgrade']);
    });

    it('leaves out Download until there is something and Full StoryWall without an upgrade', () => {
        expect(liteBarLayout({ ...host, canDownload: false, canUpgrade: false, pages: ['wishbook'] }).sheetActions).toEqual([]);
    });

    it('gives a non-host no actions', () => {
        expect(liteBarLayout({ ...host, isHost: false, pages: ['gallery', 'wishbook'] })).toEqual({
            left: ['gallery', 'wishbook'],
            middle: null,
            right: null,
            sheetActions: [],
        });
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
