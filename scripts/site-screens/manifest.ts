import type { ScreenStop, SiteScreenPicture, SiteScreensFile } from '@/lib/site/screens';

import type { CaptureLocale } from '../visual/config';
import type { Screen } from './screens';

export type Box = { x: number; y: number; width: number; height: number };
export type MarkedStop = { name: string; top: number };

// Where each stop is, in CSS pixels from the top of the picture, from the first to the last.
export function stopsFrom(box: Box, marked: MarkedStop[]): ScreenStop[] {
    const names = marked.map((stop) => stop.name);
    const repeated = names.find((name, index) => names.indexOf(name) !== index);
    if (repeated) throw new Error(`Two scroll stops are named ${repeated}`);
    const stops = marked.map(({ name, top }) => ({ name, y: Math.round(top - box.y) }));
    const outside = stops.find(({ y }) => y < 0 || y >= box.height);
    if (outside) throw new Error(`The scroll stop ${outside.name} is outside the screen`);
    return stops.sort((a, b) => a.y - b.y);
}

export type CapturedScreen = { screen: Screen; locale: CaptureLocale; picture: SiteScreenPicture };

// The pages can't fall back on a missing language, so a screen must have both, with the same stops in the same order.
export function buildScreensFile(captured: CapturedScreen[]): SiteScreensFile {
    const file: Record<string, Partial<Record<CaptureLocale, SiteScreenPicture>>> = {};
    for (const { screen, locale, picture } of captured) file[screen.name] = { ...file[screen.name], [locale]: picture };
    for (const [name, { el, en }] of Object.entries(file)) {
        if (!el || !en) throw new Error(`${name} is missing a language`);
        const names = (picture: SiteScreenPicture) => picture.stops.map((stop) => stop.name).join(', ');
        if (names(el) !== names(en)) throw new Error(`${name} has different stops in Greek (${names(el)}) and English (${names(en)})`);
    }
    return file as SiteScreensFile;
}

// Pictures of screens that are no longer in the list.
export const outdatedPictures = (onDisk: string[], wanted: string[]) => onDisk.filter((file) => !wanted.includes(file));
