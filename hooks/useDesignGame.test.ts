import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useDesignGame } from '@/hooks/useDesignGame';
import { readBest, saveBest } from '@/lib/designs/bestScore';

beforeEach(() => {
    vi.useFakeTimers();
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    window.localStorage.clear();
});

const OPTIONS = { seconds: 20, looks: 5, still: false, eventId: 'event-1' };
const open = (more: Partial<typeof OPTIONS> = {}) => renderHook((options) => useDesignGame(options), { initialProps: { ...OPTIONS, ...more } });
type Opened = ReturnType<typeof open>['result'];
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const start = (game: Opened) => act(() => game.current.start());
const popFirst = (game: Opened) => act(() => game.current.pop(game.current.flying[0].key));
// Until there is one to tap.
function popOne(game: Opened) {
    while (!game.current.flying.length) wait(50);
    popFirst(game);
}

describe('a whole game', () => {
    it('waits for the button, counts down and ends by itself', () => {
        const { result: game } = open();
        wait(30_000);
        expect(game.current).toMatchObject({ state: 'ready', score: 0, seconds: 20, flying: [] });
        start(game);
        expect(game.current).toMatchObject({ state: 'playing', score: 0, seconds: 20 });
        wait(1_100);
        expect(game.current.seconds).toBe(19);
        for (let count = 0; count < 7; count += 1) popOne(game);
        expect(game.current.score).toBe(7);
        wait(20_000);
        expect(game.current).toMatchObject({ state: 'over', score: 7, seconds: 0, best: 7, flying: [] });
        // Once the button is on again, nothing goes on after it.
        wait(700);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('lasts as long as the design says', () => {
        const { result: game } = open({ seconds: 5 });
        start(game);
        wait(4_900);
        expect(game.current).toMatchObject({ state: 'playing', seconds: 1 });
        wait(200);
        expect(game.current.state).toBe('over');
    });

    it.each([0, 1])('ends with %i', (count) => {
        const { result: game } = open();
        start(game);
        for (let index = 0; index < count; index += 1) popOne(game);
        wait(20_100);
        expect(game.current).toMatchObject({ state: 'over', score: count, best: count });
    });

    it('starts anew from the button, with a clock and a score of its own', () => {
        const { result: game } = open();
        start(game);
        popOne(game);
        wait(20_100);
        wait(1_000);
        start(game);
        expect(game.current).toMatchObject({ state: 'playing', score: 0, seconds: 20 });
        wait(19_100);
        expect(game.current).toMatchObject({ state: 'playing', seconds: 1 });
    });

    // The button comes where a finger is still tapping, and the guest would never see how many there were.
    it('isn’t started by a tap that was meant for a balloon', () => {
        const { result: game } = open();
        start(game);
        wait(20_020);
        expect(game.current.state).toBe('over');
        start(game);
        expect(game.current.state).toBe('over');
        wait(700);
        start(game);
        expect(game.current.state).toBe('playing');
    });

    it('isn’t started twice', () => {
        const { result: game } = open();
        start(game);
        popOne(game);
        wait(3_000);
        start(game);
        expect(game.current).toMatchObject({ score: 1, seconds: 17 });
    });
});

describe('the record', () => {
    it('is kept for the event, and only a better one replaces it', () => {
        saveBest('event-1', 2);
        const { result: game } = open();
        start(game);
        popOne(game);
        wait(20_100);
        expect(game.current).toMatchObject({ score: 1, best: 2, isRecord: false });
        wait(1_000);
        start(game);
        for (let count = 0; count < 3; count += 1) popOne(game);
        wait(20_100);
        expect(game.current).toMatchObject({ score: 3, best: 3, isRecord: true });
        expect([readBest('event-1'), readBest('event-2')]).toEqual([3, 0]);
    });

    it('is new when it beats the one before, not when it equals it', () => {
        const { result: game } = open();
        const play = (count: number) => {
            start(game);
            expect(game.current.isRecord).toBe(false);
            for (let index = 0; index < count; index += 1) popOne(game);
            wait(20_100);
            wait(1_000);
            return game.current.isRecord;
        };
        expect([play(0), play(2), play(2), play(3)]).toEqual([false, true, false, true]);
    });

    it('counts for as long as the page is open without storage', () => {
        for (const name of ['getItem', 'setItem'] as const)
            vi.spyOn(Storage.prototype, name).mockImplementation(() => {
                throw new Error('blocked');
            });
        const { result: game } = open();
        start(game);
        popOne(game);
        popOne(game);
        wait(20_100);
        wait(1_000);
        start(game);
        wait(20_100);
        expect(game.current).toMatchObject({ state: 'over', score: 0, best: 2 });
    });
});

describe('the balloons', () => {
    // When each came. In a page its movement ends after its time.
    function births(game: Opened, ms: number) {
        const born = new Map<number, number>();
        for (let now = 0; now < ms; now += 16) {
            for (const { key, time } of game.current.flying) {
                if (!born.has(key)) born.set(key, now);
                else if (now - born.get(key)! >= time) act(() => game.current.leave(key));
            }
            wait(16);
        }
        return [...born.values()];
    }

    it('come at once, and then every 330 to 560 ms', () => {
        const { result: game } = open();
        start(game);
        const born = births(game, 19_000);
        const gaps = born.slice(1).map((now, index) => now - born[index]);
        expect(born[0]).toBeLessThan(50);
        expect(Math.min(...gaps)).toBeGreaterThanOrEqual(320);
        expect(Math.max(...gaps)).toBeLessThanOrEqual(580);
    });

    it('are twelve at most, however few are tapped', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        const { result: game } = open({ seconds: 60 });
        start(game);
        let most = 0;
        for (let now = 0; now < 20_000; now += 50) {
            wait(50);
            most = Math.max(most, game.current.flying.length);
        }
        expect(most).toBe(12);
    });

    it('have a look, a place from left to right and a time of their own, and start at the bottom', () => {
        const { result: game } = open();
        start(game);
        wait(4_000);
        const { flying } = game.current;
        expect(flying.length).toBeGreaterThan(4);
        for (const { look, x, y, time } of flying) {
            expect([0, 1, 2, 3, 4]).toContain(look);
            expect(x).toBeGreaterThanOrEqual(0);
            expect(x).toBeLessThanOrEqual(1);
            expect(y).toBe(1);
            expect(time).toBeGreaterThan(2_300);
            expect(time).toBeLessThanOrEqual(4_300);
        }
        expect(new Set(flying.map(({ key }) => key)).size).toBe(flying.length);
        expect(new Set(flying.map(({ x }) => x)).size).toBe(flying.length);
    });

    // His: 45 ms less for every second of twenty. A longer game gets as fast, and never faster.
    it.each([5, 20, 60])('rise faster as the time runs down, in a game of %i seconds', (seconds) => {
        vi.spyOn(Math, 'random').mockReturnValue(0.5);
        const { result: game } = open({ seconds });
        start(game);
        wait(20);
        const [{ time: first }] = game.current.flying;
        wait((seconds - 1) * 1_000);
        const last = game.current.flying.at(-1)!.time;
        expect(first).toBeGreaterThan(3_440);
        expect(first).toBeLessThanOrEqual(3_450);
        expect(last).toBeLessThan(first - 600);
        expect(last).toBeGreaterThanOrEqual(3_450 - 900);
    });

    it('go when their movement ends, and count for nothing then', () => {
        const { result: game } = open();
        start(game);
        wait(20);
        const [{ key }] = game.current.flying;
        act(() => game.current.leave(key));
        expect(game.current.flying.map((one) => one.key)).not.toContain(key);
        act(() => game.current.pop(key));
        expect(game.current.score).toBe(0);
    });

    // Without one, a design whose balloons have no movement would be full after five seconds.
    it('go by themselves when no movement of theirs ever ends', () => {
        const { result: game } = open();
        start(game);
        wait(20);
        const [{ key, time }] = game.current.flying;
        wait(time);
        expect(game.current.flying.map((one) => one.key)).toContain(key);
        wait(time + 50);
        expect(game.current.flying.map((one) => one.key)).not.toContain(key);
    });

    it('count once, also for two fingers at the same moment', () => {
        const { result: game } = open();
        start(game);
        wait(20);
        const { flying, pop } = game.current;
        act(() => {
            pop(flying[0].key);
            pop(flying[0].key);
        });
        expect(game.current.score).toBe(1);
    });

    it('all count when several are tapped at the same moment', () => {
        const { result: game } = open();
        start(game);
        wait(1_500);
        const { flying, pop } = game.current;
        act(() => flying.slice(0, 3).forEach(({ key }) => pop(key)));
        expect(game.current.score).toBe(3);
    });

    it('count for nothing after the end', () => {
        const { result: game } = open();
        start(game);
        wait(19_900);
        const { flying, pop } = game.current;
        wait(200);
        act(() => pop(flying[0].key));
        expect(game.current).toMatchObject({ state: 'over', score: 0 });
    });
});

describe('with movement off', () => {
    it('a balloon stands in a place of its own for two seconds', () => {
        const { result: game } = open({ still: true });
        start(game);
        wait(20);
        const [{ key }] = game.current.flying;
        wait(1_950);
        const { flying } = game.current;
        expect(flying[0]).toMatchObject({ key, time: 2_000 });
        expect(new Set(flying.map(({ y }) => y)).size).toBe(flying.length);
        expect(flying.every(({ y }) => y >= 0 && y <= 1)).toBe(true);
        wait(60);
        expect(game.current.flying.map((one) => one.key)).not.toContain(key);
    });

    it('it can be tapped all the same, and the game ends as any other', () => {
        const { result: game } = open({ still: true });
        start(game);
        for (let count = 0; count < 4; count += 1) popOne(game);
        wait(20_100);
        expect(game.current).toMatchObject({ state: 'over', score: 4, best: 4 });
    });
});

describe('leaving', () => {
    const hide = (isHidden: boolean) => {
        vi.spyOn(document, 'hidden', 'get').mockReturnValue(isHidden);
        act(() => void document.dispatchEvent(new Event('visibilitychange')));
    };

    it('the page stops the game, and coming back doesn’t start it', () => {
        const { result: game } = open();
        start(game);
        popOne(game);
        hide(true);
        expect(game.current).toMatchObject({ state: 'ready', score: 0, seconds: 20, flying: [] });
        expect(vi.getTimerCount()).toBe(0);
        hide(false);
        wait(5_000);
        expect(game.current.state).toBe('ready');
        start(game);
        expect(game.current.state).toBe('playing');
    });

    it('the section stops it too, and it leaves no record', () => {
        const { result: game } = open();
        start(game);
        popOne(game);
        act(() => game.current.stop());
        expect(game.current).toMatchObject({ state: 'ready', score: 0, flying: [] });
        expect(readBest('event-1')).toBe(0);
    });

    // A frame can come between the stop and the next drawing. It left a balloon hanging there.
    it('nothing flies up after the stop', () => {
        const { result: game } = open();
        start(game);
        wait(1_000);
        act(() => {
            game.current.stop();
            vi.advanceTimersByTime(1_000);
        });
        expect(game.current).toMatchObject({ state: 'ready', score: 0, flying: [] });
    });

    it('stops nothing when no game is on', () => {
        const { result: game } = open();
        start(game);
        popOne(game);
        wait(20_100);
        act(() => game.current.stop());
        hide(true);
        expect(game.current).toMatchObject({ state: 'over', score: 1 });
    });

    it('leaves no clock behind when the section goes', () => {
        const { result: game, unmount } = open();
        start(game);
        unmount();
        expect(vi.getTimerCount()).toBe(0);
    });
});
