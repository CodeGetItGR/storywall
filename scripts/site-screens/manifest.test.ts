// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { buildScreensFile, outdatedPictures, stopsFrom } from './manifest';
import { type Screen, SCREENS } from './screens';

const box = { x: 0, y: 20, width: 390, height: 2000 };

describe('stopsFrom', () => {
    it('measures each stop from the top of the screen, in order', () => {
        const stops = stopsFrom(box, [
            { name: 'second', top: 620.4 },
            { name: 'first', top: 20 },
        ]);
        expect(stops).toEqual([
            { name: 'first', y: 0 },
            { name: 'second', y: 600 },
        ]);
    });

    it('refuses a stop outside the screen, or two with one name', () => {
        expect(() => stopsFrom(box, [{ name: 'above', top: 0 }])).toThrow('above');
        expect(() => stopsFrom(box, [{ name: 'below', top: 2020 }])).toThrow('below');
        expect(() =>
            stopsFrom(box, [
                { name: 'post', top: 30 },
                { name: 'post', top: 40 },
            ]),
        ).toThrow('Two scroll stops are named post');
    });
});

describe('buildScreensFile', () => {
    const screen: Screen = { name: 'feed', storyId: 's' };
    const picture = (...names: string[]) => ({ width: 1170, height: 6000, stops: names.map((name, index) => ({ name, y: index * 100 })) });

    it('keeps each language of a screen under its name', () => {
        const file = buildScreensFile([
            { screen, locale: 'en', picture: picture('top') },
            { screen, locale: 'el', picture: { ...picture('top'), height: 6100 } },
        ]);
        expect(file.feed.en.height).toBe(6000);
        expect(file.feed.el.height).toBe(6100);
    });

    it('refuses a screen with one language, or with other stops in the second', () => {
        expect(() => buildScreensFile([{ screen, locale: 'en', picture: picture() }])).toThrow('feed is missing a language');
        expect(() =>
            buildScreensFile([
                { screen, locale: 'en', picture: picture('top') },
                { screen, locale: 'el', picture: picture('top', 'post') },
            ]),
        ).toThrow('different stops');
    });
});

describe('screens', () => {
    it('gives every screen its own name and story', () => {
        expect(new Set(SCREENS.map(({ name }) => name)).size).toBe(SCREENS.length);
        expect(new Set(SCREENS.map(({ storyId }) => storyId)).size).toBe(SCREENS.length);
    });

    it('finds the pictures no screen uses any more', () => {
        expect(outdatedPictures(['a-el.webp', 'old-el.webp'], ['a-el.webp', 'a-en.webp'])).toEqual(['old-el.webp']);
    });
});
