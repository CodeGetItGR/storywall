import { describe, expect, it } from 'vitest';

import { bowLayout, bowTimeline } from '@/lib/openings/bow';
import { doorsLayout, doorsTimeline, panelPath } from '@/lib/openings/doors';
import { glassLayout, glassTimeline, glassWithHole } from '@/lib/openings/glass';
import type { Timeline } from '@/lib/openings/timeline';

const SCREENS = [
    { width: 390, height: 844 },
    { width: 320, height: 568 },
    { width: 844, height: 390 },
    { width: 1440, height: 900 },
    { width: 375, height: 812 },
    { width: 667, height: 375 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1920, height: 1080 },
];
const lastMove = ({ moves }: Timeline) => Math.max(...moves.map(({ delay, duration }) => delay + duration));
const TAP = { x: 100, y: 200 };

describe('every other opening', () => {
    it.each<[string, Timeline, number]>([
        ['doors', doorsTimeline(), 2200],
        ['bow', bowTimeline(), 2600],
        ['glass', glassTimeline(glassLayout(SCREENS[0]), TAP), 2000],
    ])('%s ends once everything has moved, in the time it was given', (_name, timeline, most) => {
        const end = timeline.fade.delay + timeline.fade.duration;
        expect(timeline.fade.delay).toBeGreaterThanOrEqual(lastMove(timeline));
        expect(end).toBeLessThanOrEqual(most);
    });
});

describe('doorsLayout', () => {
    it.each(SCREENS)('keeps the panels inside their doors, clear of the seal, on $width x $height', (screen) => {
        const { panels, half, seal } = doorsLayout(screen);
        for (const [door, list] of [
            [0, panels.left],
            [half, panels.right],
        ] as const) {
            for (const { x, y, width, height } of list) {
                expect(x).toBeGreaterThan(door);
                expect(x + width).toBeLessThan(door + half);
                expect(height).toBeGreaterThan(20);
                expect(y).toBeGreaterThan(0);
                expect(y + height).toBeLessThan(screen.height);
            }
            expect(list[0].y + list[0].height).toBeLessThan(screen.height / 2 - seal / 2);
            expect(list[1].y).toBeGreaterThan(screen.height / 2 + seal / 2);
        }
    });

    it('draws square and arched panels', () => {
        const panel = { x: 10, y: 20, width: 100, height: 200 };
        expect(panelPath({ ...panel, arched: false }, 0)).toBe('M10 220V20H110V220Z');
        expect(panelPath({ ...panel, arched: true }, 0)).toBe('M10 220V51Q10 20 60 20Q110 20 110 51V220Z');
    });
});

describe('bowLayout', () => {
    // The knot is 34 of the drawing's 260 units (parts/Bow): a taller ribbon reads as a bar with a bow stuck on it.
    it.each(SCREENS)('ties a ribbon no wider than the knot on $width x $height', (screen) => {
        const { ribbon, bow } = bowLayout(screen);
        expect(ribbon.width).toBeLessThanOrEqual((bow * 34) / 260);
    });

    it.each(SCREENS)('keeps the bow on the screen on $width x $height', (screen) => {
        const { ribbon, bow, hint, title } = bowLayout(screen);
        expect(bow).toBeLessThanOrEqual(screen.width);
        expect(ribbon.top + bow / 2).toBeLessThan(screen.height);
        expect(title.top + title.height / 2).toBeLessThan(hint);
    });

    // The tails hang 124 of the drawing's 260 units under the bow's middle (parts/Bow).
    it.each(SCREENS)('keeps the title under the tails on $width x $height', (screen) => {
        const { ribbon, bow, title } = bowLayout(screen);
        expect(title.top - title.height / 2).toBeGreaterThanOrEqual(ribbon.top + (bow * 124) / 260 - 0.001);
        expect(title.height).toBeGreaterThan(50);
    });
});

describe('glassWithHole', () => {
    const screen = { width: 390, height: 844 };
    const points = (path: string) => path.split(',').length;

    it('has the same number of points at every size, so it can grow', () => {
        expect(points(glassWithHole(screen, TAP, 0))).toBe(points(glassWithHole(screen, TAP, 900)));
    });

    it('starts at the tap and ends past the farthest corner', () => {
        const { moves } = glassTimeline(glassLayout(screen), TAP);
        const [start, end] = moves.find(({ part }) => part === 'glass')!.frames;
        expect(start.clipPath).toBe(glassWithHole(screen, TAP, 0));
        const right = Number(/, 0px 0px, ([\d.]+)px 200\.0px/.exec(String(end.clipPath))?.[1]);
        expect(right - TAP.x).toBeGreaterThan(Math.hypot(290, 644));
    });
});
