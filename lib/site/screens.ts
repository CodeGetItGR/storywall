import type { Locale } from '@/i18n/config';

import screensFile from './screens.json';

// The app screens the landing pages show, saved from their stories by scripts/site-screens/capture.ts.

// A place to pause the scroll, in CSS pixels from the top of the picture at 390px wide.
export type ScreenStop = { name: string; y: number };
// The picture's own size: three times what it is drawn from.
export type SiteScreenPicture = { width: number; height: number; stops: ScreenStop[] };
export type SiteScreensFile = Record<string, Record<Locale, SiteScreenPicture>>;

export type SiteScreenName = keyof typeof screensFile;

const PICTURE_SCALE = 3;

// `stops` are parts of the picture's height, so they hold at any size it is drawn.
export function siteScreen(name: SiteScreenName, locale: Locale) {
    const { width, height, stops } = (screensFile as SiteScreensFile)[name][locale];
    return {
        src: `/site/screens/${name}-${locale}.webp`,
        width,
        height,
        stops: stops.map((stop) => ({ name: stop.name, at: (stop.y * PICTURE_SCALE) / height })),
    };
}
