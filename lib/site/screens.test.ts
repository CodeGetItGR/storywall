// @vitest-environment node
import { readdirSync } from 'node:fs';

import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { locales } from '@/i18n/config';
import { pictureFile, PICTURES_DIR, SCREENS } from '@/scripts/site-screens/screens';

import { siteScreen, type SiteScreenName } from './screens';
import screensFile from './screens.json';

const names = Object.keys(screensFile) as SiteScreenName[];
const all = names.flatMap((name) => locales.map((locale) => [name, locale] as const));

describe('site screens', () => {
    it('has every screen of the capture script, and no other', () => {
        expect(names).toEqual(SCREENS.map(({ name }) => name));
        expect(readdirSync(PICTURES_DIR).sort()).toEqual(all.map(([name, locale]) => pictureFile(name, locale)).sort());
    });

    it.each(all)('%s (%s) has a picture of the size it says', async (name, locale) => {
        const screen = siteScreen(name, locale);
        const { width, height, format } = await sharp(`public${screen.src}`).metadata();
        expect({ width, height, format }).toEqual({ width: screen.width, height: screen.height, format: 'webp' });
        for (const stop of screen.stops) {
            expect(stop.at).toBeGreaterThanOrEqual(0);
            expect(stop.at).toBeLessThan(1);
        }
    });

    it('has the stops the home page pauses at', () => {
        for (const locale of locales) {
            const stops = siteScreen('feed-strip', locale).stops;
            expect(stops.map(({ name }) => name)).toEqual(['top', 'stories', 'first-post', 'second-post', 'third-post']);
            expect(stops[0].at).toBe(0);
        }
    });
});
