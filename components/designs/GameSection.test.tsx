import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { GameSection } from '@/components/designs/GameSection';
import { compileSmall } from '@/lib/designs/compile/testDesign';
import type { DesignPack } from '@/lib/designs/format';
import { throwStars } from '@/lib/designs/runtime/stars';

vi.mock('@/lib/designs/runtime/stars', () => ({ throwStars: vi.fn() }));

const same = (word: string) => ({ el: word, en: word });
const WORDS = {
    heading: { el: 'Παιχνίδι', en: 'Game' },
    ask: same('Πόσα;'),
    start: { el: 'Παίζουμε!', en: 'Play!' },
    again: { el: 'Πάλι!', en: 'Again!' },
    result: { el: 'Σκάσατε {n}!', en: 'You popped {n}!' },
    resultOne: same('Ένα!'),
    record: { el: 'Ρεκόρ: {n}', en: 'Best: {n}' },
};
const LOOK = '<button class="balloon" data-item data-label="tiger" data-burst="stars"><img src="img/a.webp"></button>';
const PAGE = (look = LOOK, area = ' data-burst="stars"') => `<section data-section="game">
    <h2 data-text="heading"></h2>
    <div class="sky" data-game="tap" data-seconds="10"${area}>${look}${look}</div>
    <b data-text="score"></b><i data-text="seconds"></i>
    <p data-text="ask" data-unless="result"></p>
    <p class="said" data-text="result"></p>
    <div data-app="game-start"></div>
</section>`;

async function packOf(body: string): Promise<DesignPack> {
    const { pack, problems } = await compileSmall({ body, json: { texts: { game: WORDS }, labels: { tiger: { el: 'Μπαλόνι', en: 'Balloon' } } } });
    expect(problems).toEqual([]);
    return pack!;
}
let usual: DesignPack;
beforeAll(async () => {
    usual = await packOf(PAGE());
});

// Each observer with what it watches: a test says what is on screen.
type Watching = { by: FakeObserver; element: Element; tell: (isOnScreen: boolean) => void };
let watching: Watching[] = [];
class FakeObserver {
    constructor(private readonly heard: (entries: { isIntersecting: boolean; target: Element }[]) => void) {}
    observe(element: Element) {
        watching.push({ by: this, element, tell: (isIntersecting) => this.heard([{ isIntersecting, target: element }]) });
    }
    unobserve() {}
    disconnect() {
        watching = watching.filter(({ by }) => by !== this);
    }
}
const fetched: string[] = [];
beforeEach(() => {
    vi.useFakeTimers();
    watching = [];
    fetched.length = 0;
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    vi.stubGlobal(
        'Image',
        class {
            set src(url: string) {
                fetched.push(url);
            }
        },
    );
    vi.mocked(throwStars).mockClear();
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
    window.localStorage.clear();
});

type Drawn = { pack?: DesignPack; still?: boolean; lang?: 'el' | 'en' };
const draw = ({ pack = usual, still = false, lang = 'el' }: Drawn = {}) =>
    render(
        <div className={still ? 'dz_still' : undefined}>
            <GameSection
                pack={pack}
                urls={Object.fromEntries(Object.keys(pack.pictures).map((id) => [id, `/${id}.webp`]))}
                name="game"
                id="game"
                lang={lang}
                ctx={{}}
                words={WORDS}
                eventId="event-1"
                still={still}
                secondsLeft="Μένουν: {n}"
            />
        </div>,
    );
const one = (selector: string) => document.querySelector<HTMLElement>(selector);
const area = () => one('.dz-sky')!;
const balloons = () => [...area().querySelectorAll<HTMLElement>('.dz-balloon')];
const start = () => fireEvent.click(screen.getByRole('button', { name: /Παίζουμε!|Πάλι!/ }));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const score = () => one('.dz_text-score')!.textContent;
// jsdom has no AnimationEvent, and React listens to the event's older name there.
const movementEnds = (element: Element) => fireEvent(element, new Event('webkitAnimationEnd', { bubbles: true }));

describe('the game on the page', () => {
    it('shows its button and nothing in the air until it is tapped', () => {
        draw();
        wait(5_000);
        expect(balloons()).toEqual([]);
        expect([score(), one('.dz_text-seconds')!.textContent, one('.dz_text-ask')!.textContent]).toEqual(['0', '10', 'Πόσα;']);
        start();
        expect(screen.queryByRole('button', { name: 'Παίζουμε!' })).toBeNull();
        expect(one('.dz_app-game-start')).toBeNull();
        wait(3_000);
        expect(balloons().length).toBeGreaterThan(3);
        expect(one('.dz_text-seconds')!.textContent).toBe('7');
    });

    it('gives each balloon its place and its time, and a name', () => {
        draw();
        start();
        wait(20);
        const [balloon] = balloons();
        const { style } = balloon;
        expect(Number(style.getPropertyValue('--x'))).toBeLessThan(1);
        expect(style.getPropertyValue('--y')).toBe('1');
        expect(style.getPropertyValue('--time')).toMatch(/^\d{4}ms$/);
        expect(balloon.getAttribute('aria-label')).toBe('Μπαλόνι');
        expect(within(balloon).getByRole('img', { hidden: true })).toBeTruthy();
    });

    // A new one or one less must not start the others' movement again.
    it('leaves the others alone when one comes or goes', () => {
        draw();
        start();
        wait(1_500);
        const [first, second, third] = balloons();
        const look = second.getAttribute('style');
        fireEvent.pointerDown(first);
        wait(600);
        expect(balloons().slice(0, 2)).toEqual([second, third]);
        expect(balloons()[0]).toBe(second);
        expect(second.getAttribute('style')).toBe(look);
    });

    it('says the result with the record at the end, and offers another', () => {
        draw();
        start();
        wait(1_500);
        balloons()
            .slice(0, 2)
            .forEach((balloon) => fireEvent.pointerDown(balloon));
        wait(10_000);
        expect(one('.dz-said')!.textContent).toBe('Σκάσατε 2! Ρεκόρ: 2');
        expect(one('.dz_text-ask')).toBeNull();
        expect(balloons()).toEqual([]);
        wait(1_000);
        fireEvent.click(screen.getByRole('button', { name: 'Πάλι!' }));
        expect([score(), one('.dz-said')]).toEqual(['0', null]);
    });

    it('shows its button as off for as long as it doesn’t answer', () => {
        draw();
        const isOff = () => screen.getByRole('button', { name: /Παίζουμε!|Πάλι!/ }).getAttribute('aria-disabled');
        expect(isOff()).toBe('false');
        start();
        wait(10_020);
        expect(isOff()).toBe('true');
        start();
        expect(one('.dz-said')).not.toBeNull();
        wait(700);
        expect(isOff()).toBe('false');
        start();
        expect(one('.dz-said')).toBeNull();
    });

    it('speaks the guest’s language', () => {
        draw({ lang: 'en' });
        fireEvent.click(screen.getByRole('button', { name: 'Play!' }));
        wait(10_020);
        expect(one('.dz-said')!.textContent).toBe('You popped 0!');
        expect(screen.getByRole('button', { name: 'Again!' })).toBeTruthy();
    });
});

describe('a tap', () => {
    it('counts when the finger goes down, and once', () => {
        draw();
        start();
        wait(20);
        const [balloon] = balloons();
        fireEvent.pointerDown(within(balloon).getByRole('img', { hidden: true }));
        expect([score(), balloon.isConnected]).toEqual(['1', false]);
        // The rest of the same tap, and a second finger that came too late
        for (const more of [fireEvent.pointerUp, fireEvent.click, fireEvent.pointerDown]) more(balloon);
        expect(score()).toBe('1');
    });

    // By the time the finger lifts, another balloon can be where the first one was. The browser's click goes to that one.
    it('doesn’t take the balloon behind it too', () => {
        draw();
        start();
        wait(1_500);
        const [first, second, third] = balloons();
        fireEvent.pointerDown(first);
        fireEvent.click(second, { detail: 1 });
        expect([score(), second.isConnected]).toEqual(['1', true]);
        // One that slid away has no click, and Enter after it counts all the same. So does a click that nothing came before.
        fireEvent.pointerDown(area());
        fireEvent.click(second);
        fireEvent.pointerDown(area());
        fireEvent.click(area(), { detail: 1 });
        fireEvent.click(third, { detail: 1 });
        expect(score()).toBe('3');
    });

    it('beside every balloon does nothing', () => {
        draw();
        start();
        wait(20);
        fireEvent.pointerDown(area());
        fireEvent.click(area());
        expect([score(), balloons().length]).toEqual(['0', 1]);
        expect(throwStars).not.toHaveBeenCalled();
    });

    // Enter, Space and a screen reader's double tap all come as a click.
    it('by the keyboard counts too', () => {
        draw();
        start();
        wait(20);
        fireEvent.click(balloons()[0]);
        expect(score()).toBe('1');
    });

    it('throws nine stars from under the finger, and the end of the game thirty', () => {
        draw();
        start();
        wait(1_500);
        const [first, second] = balloons();
        fireEvent.pointerDown(first, { clientX: 40, clientY: 90 });
        fireEvent.click(second);
        expect(vi.mocked(throwStars).mock.calls).toEqual([
            [first, { count: 9, at: { x: 40, y: 90 } }],
            [second, { count: 9, at: undefined }],
        ]);
        vi.mocked(throwStars).mockClear();
        wait(10_000);
        expect(throwStars).toHaveBeenCalledExactlyOnceWith(area(), { count: 30 });
    });

    it('throws none where the design wants none, or with movement off', async () => {
        const plain = await packOf(PAGE(LOOK.replace(' data-burst="stars"', ''), ''));
        for (const drawn of [{ pack: plain }, { still: true }]) {
            draw(drawn);
            start();
            wait(20);
            fireEvent.pointerDown(balloons()[0]);
            expect(score()).toBe('1');
            wait(10_100);
            expect(one('.dz-said')).not.toBeNull();
            cleanup();
        }
        expect(throwStars).not.toHaveBeenCalled();
    });
});

describe('a balloon', () => {
    const moving = (...all: { playState: string; endTime: number }[]) => {
        HTMLElement.prototype.getAnimations = () =>
            all.map(({ playState, endTime }) => ({ playState, effect: { getComputedTiming: () => ({ endTime }) } })) as unknown as Animation[];
    };

    it('goes when its movement ends', () => {
        draw();
        start();
        wait(20);
        const [balloon] = balloons();
        moving({ playState: 'finished', endTime: 3_000 }, { playState: 'running', endTime: Infinity });
        movementEnds(balloon);
        expect([balloon.isConnected, score()]).toEqual([false, '0']);
    });

    // It may turn in while it rises.
    it('stays while another movement of it still goes on', () => {
        draw();
        start();
        wait(20);
        const [balloon] = balloons();
        moving({ playState: 'finished', endTime: 300 }, { playState: 'running', endTime: 3_000 });
        movementEnds(balloon.firstElementChild!);
        expect(balloon.isConnected).toBe(true);
    });

    it('has its picture before the first one flies', () => {
        draw();
        const near = () => watching.forEach(({ tell }) => tell(true));
        expect(fetched).toEqual([]);
        act(near);
        expect(new Set(fetched)).toEqual(new Set(Object.keys(usual.pictures).map((id) => `/${id}.webp`)));
    });
});

describe('for a screen reader', () => {
    it('the result is said when the game ends, from a place that was there before', () => {
        draw();
        const status = screen.getByRole('status');
        expect(status.textContent).toBe('');
        start();
        wait(20);
        fireEvent.pointerDown(balloons()[0]);
        expect(status.textContent).toBe('');
        wait(10_000);
        expect(screen.getByRole('status')).toBe(status);
        expect(status.textContent).toBe('Ένα! Ρεκόρ: 1');
    });

    // The design shows the same words, and a guest who reads through the page would come to them twice.
    it('the result is only the design’s own a few seconds later, and the next one is said too', () => {
        draw();
        const status = screen.getByRole('status');
        for (const _ of ['one', 'the same again']) {
            start();
            wait(10_100);
            expect(status.textContent).toBe('Σκάσατε 0!');
            wait(7_000);
            expect([status.textContent, one('.dz-said')!.textContent]).toEqual(['', 'Σκάσατε 0!']);
        }
    });

    it('the clock has a name and keeps quiet, and the play area is called after the game', () => {
        draw();
        const clock = screen.getByRole('timer', { name: 'Μένουν: 10' });
        expect(clock.getAttribute('aria-live')).toBeNull();
        expect(screen.getByRole('group', { name: 'Παιχνίδι' })).toBe(area());
    });
});

describe('the keyboard’s focus', () => {
    it('stays in the game: from the button to the play area, and back to the button', () => {
        draw();
        const button = screen.getByRole('button', { name: 'Παίζουμε!' });
        act(() => button.focus());
        fireEvent.click(button);
        expect(document.activeElement).toBe(area());
        wait(10_100);
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Πάλι!' }));
    });

    it('goes to the play area with a balloon that goes, also when it flies away', () => {
        draw();
        start();
        wait(1_500);
        for (const go of [fireEvent.click, movementEnds]) {
            const [balloon] = balloons();
            act(() => balloon.focus());
            go(balloon);
            expect(balloon.isConnected).toBe(false);
            expect(document.activeElement).toBe(area());
        }
        const last = balloons().at(-1)!;
        act(() => last.focus());
        wait(10_000);
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Πάλι!' }));
    });

    it('is left alone when it is somewhere else', () => {
        draw();
        const other = document.body.appendChild(document.createElement('button'));
        other.focus();
        start();
        wait(20);
        fireEvent.pointerDown(balloons()[0]);
        expect(document.activeElement).toBe(other);
        wait(10_100);
        expect(document.activeElement).toBe(other);
        other.remove();
    });
});

describe('a game nobody sees', () => {
    // A screen reader presses a button that the page is still scrolling to.
    it('goes on when it starts before its section is on the screen', () => {
        draw();
        start();
        const section = watching.filter(({ element }) => element === one('[data-dz-section="game"]')).at(-1)!;
        act(() => section.tell(false));
        wait(1_500);
        expect(balloons().length).toBeGreaterThan(0);
    });

    it('stops when its section leaves the screen, and waits for the button', () => {
        draw();
        start();
        wait(1_500);
        fireEvent.pointerDown(balloons()[0]);
        const section = watching.filter(({ element }) => element === one('[data-dz-section="game"]')).at(-1)!;
        act(() => section.tell(true));
        expect(score()).toBe('1');
        act(() => section.tell(false));
        expect([score(), balloons().length, one('.dz-said')]).toEqual(['0', 0, null]);
        wait(10_000);
        expect(screen.getByRole('button', { name: 'Παίζουμε!' })).toBeTruthy();
        expect(throwStars).toHaveBeenCalledOnce();
    });
});
