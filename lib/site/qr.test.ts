// @vitest-environment node
import { existsSync } from 'node:fs';

import jsQR from 'jsqr';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { locales } from '@/i18n/config';
import { ALBUM_GRID, QR_CARD_DESIGNS, QR_DAY_TABS, QR_GUEST_PAGE_HREF, qrCardPicture, qrDayPicture, qrEventTiles, qrPicture } from '@/lib/site/qr';
import { siteScreen } from '@/lib/site/screens';

describe('the events of the QR page', () => {
    it('are four, none of them corporate, and link only to live pages', () => {
        expect(qrEventTiles('el', ['WEDDING']).map(({ key, href }) => [key, href])).toEqual([
            ['WEDDING', '/el/gamos'],
            ['BAPTISM', null],
            ['PRIVATE_PARTY', null],
            ['GENDER_REVEAL', null],
        ]);
        expect(qrEventTiles('en', ['WEDDING', 'BAPTISM'])[1].href).toBe('/baptisms');
    });
});

describe('the QR code on the page', () => {
    it.each(['qr-code', 'qr-card'])('%s opens the page a guest gets in the demo', async (name) => {
        const { data, info } = await sharp(`public${qrPicture(name)}`)
            .flatten({ background: '#fff' })
            .extend({ top: 30, bottom: 30, left: 30, right: 30, background: '#fff' })
            .ensureAlpha()
            .raw()
            .toBuffer({ resolveWithObject: true });
        const code = jsQR(new Uint8ClampedArray(data), info.width, info.height);
        expect(code?.data).toBe(`https://www.storywall.gr${QR_GUEST_PAGE_HREF}`);
        expect(existsSync('app/(main)/demo/[eventType]/invite/page.tsx')).toBe(true);
    });
});

describe('the pictures', () => {
    it('exist for every card design and every step of the day', () => {
        const cards = QR_CARD_DESIGNS.flatMap(({ key }) => locales.map((locale) => qrCardPicture(key, locale)));
        const steps = QR_DAY_TABS.flatMap((tab) => [0, 1, 2, 3, 4].map((step) => qrDayPicture(tab, step)));
        for (const src of [...cards, ...steps]) expect(existsSync(`public${src}`), src).toBe(true);
    });

    // The hero's photos land in the first four places of the album. A new capture of the screen may move them.
    it.each(locales)('have the album photos where the hero lands on them (%s)', async (locale) => {
        const { src, width } = siteScreen('gallery', locale);
        const { data } = await sharp(`public${src}`).removeAlpha().greyscale().raw().toBuffer({ resolveWithObject: true });
        const darkShare = (y: number) => {
            const row = data.subarray(y * width + ALBUM_GRID.lefts[0] + 40, y * width + ALBUM_GRID.lefts[0] + ALBUM_GRID.cell - 40);
            return row.filter((value) => value < 235).length / row.length;
        };
        for (const top of [ALBUM_GRID.top[locale], ALBUM_GRID.top[locale] + ALBUM_GRID.pitch]) {
            expect(darkShare(top - 6)).toBe(0);
            expect(darkShare(top + 6)).toBeGreaterThan(0.5);
            expect(darkShare(top + ALBUM_GRID.cell + 6)).toBe(0);
        }
    });
});
