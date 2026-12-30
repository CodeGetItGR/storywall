// Saves the app screens the landing pages show (docs/storybook.md):
//   npm run site-screens                            build Storybook, then save every screen that changed
//   npm run site-screens -- --storybook <dir>       use a Storybook that is already built
//   npm run site-screens -- --only feed-top,gallery save only these screens

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import type { Browser, Page } from 'playwright-core';
import { format, resolveConfig } from 'prettier';

import type { SiteScreensFile } from '@/lib/site/screens';

import { onStory, stableFrame } from '../visual/capture';
import { type CaptureLocale, CONCURRENCY, LOCALES } from '../visual/config';
import { runPool } from '../visual/pool';
import { buildStorybook, print, STORYBOOK_DIR, withStorybook } from '../visual/steps';
import { type Box, buildScreensFile, type CapturedScreen, type MarkedStop, outdatedPictures, stopsFrom } from './manifest';
import { samePicture, sizeOf, toWebp } from './pictures';
import { MANIFEST_FILE, MAX_PICTURE_SIDE, pictureFile, PICTURES_DIR, type Screen, SCREEN_SCALE, SCREEN_VIEWPORT, SCREENS } from './screens';

type Taken = { png: Buffer; box: Box; stops: MarkedStop[] };

// The marked box and its stops, measured on the page as it is drawn.
function readMarks(): { boxes: Box[]; stops: MarkedStop[] } {
    const boxOf = (element: Element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x: x + window.scrollX, y: y + window.scrollY, width, height };
    };
    return {
        boxes: [...document.querySelectorAll('[data-site-screen]')].map(boxOf),
        stops: [...document.querySelectorAll<HTMLElement>('[data-scroll-stop]')].map((element) => ({
            name: element.dataset.scrollStop ?? '',
            top: boxOf(element).y,
        })),
    };
}

// Lets a transparent screen (the bar alone) show what is under it on the landing page.
const clearPage = () =>
    document.querySelectorAll<HTMLElement>('html, body, #storybook-root').forEach((element) => {
        element.style.setProperty('background', 'transparent', 'important');
    });

async function take(page: Page, screen: Screen): Promise<Taken | null> {
    if (screen.transparent) await page.evaluate(clearPage);
    const { boxes, stops } = await page.evaluate(readMarks);
    if (boxes.length !== 1) throw new Error(`Expected one data-site-screen, found ${boxes.length}`);
    const [box] = boxes;
    if (box.height * SCREEN_SCALE > MAX_PICTURE_SIDE) throw new Error(`Too tall for a picture: ${box.height}px`);
    const png = await stableFrame(page, { fullPage: true, clip: box, scale: 'device', omitBackground: Boolean(screen.transparent) });
    return png && { png, box, stops };
}

// Saves one screen in one language. The file is written only when the screen looks different.
async function saveScreen(browser: Browser, origin: string, screen: Screen, locale: CaptureLocale): Promise<CapturedScreen & { changed: boolean }> {
    const view = { storyId: screen.storyId, locale, viewport: SCREEN_VIEWPORT, deviceScaleFactor: SCREEN_SCALE };
    let shot = await onStory(browser, origin, view, (page) => take(page, screen));
    if ('error' in shot && shot.retry) shot = await onStory(browser, origin, view, (page) => take(page, screen));
    if ('error' in shot) throw new Error(`${screen.name} (${locale}): ${shot.error}`);
    const { png, box, stops } = shot.result;
    const file = join(PICTURES_DIR, pictureFile(screen.name, locale));
    const webp = await toWebp(png);
    const changed = !existsSync(file) || !(await samePicture(readFileSync(file), webp));
    if (changed) writeFileSync(file, webp);
    const picture = { ...(await sizeOf(webp)), stops: stopsFrom(box, stops) };
    return { screen, locale, picture, changed };
}

async function writeManifest(file: SiteScreensFile) {
    const options = await resolveConfig(MANIFEST_FILE);
    writeFileSync(MANIFEST_FILE, await format(JSON.stringify(file), { ...options, parser: 'json' }));
}

async function main() {
    const { values } = parseArgs({ options: { storybook: { type: 'string' }, only: { type: 'string' } } });
    const only = values.only?.split(',');
    const unknown = only?.find((name) => !SCREENS.some((screen) => screen.name === name));
    if (unknown) throw new Error(`No screen named ${unknown}`);
    const screens = only ? SCREENS.filter((screen) => only.includes(screen.name)) : SCREENS;

    if (!values.storybook) buildStorybook(process.cwd(), STORYBOOK_DIR);
    mkdirSync(PICTURES_DIR, { recursive: true });

    const jobs = screens.flatMap((screen) => LOCALES.map((locale) => ({ screen, locale })));
    const captured = await withStorybook(values.storybook ?? STORYBOOK_DIR, (browser, origin) =>
        runPool(jobs, CONCURRENCY, async ({ screen, locale }) => {
            const saved = await saveScreen(browser, origin, screen, locale);
            print(`${saved.changed ? 'Saved' : 'Same '} ${pictureFile(screen.name, locale)} ${saved.picture.width}x${saved.picture.height}`);
            return saved;
        }),
    );

    const taken = buildScreensFile(captured);
    if (only) {
        await writeManifest({ ...(JSON.parse(readFileSync(MANIFEST_FILE, 'utf8')) as SiteScreensFile), ...taken });
        return;
    }
    await writeManifest(taken);
    const wanted = jobs.map(({ screen, locale }) => pictureFile(screen.name, locale));
    for (const file of outdatedPictures(readdirSync(PICTURES_DIR), wanted)) rmSync(join(PICTURES_DIR, file));
}

main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
