import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DesignRoot } from '@/components/designs/DesignRoot';
import { DesignSection } from '@/components/designs/DesignSection';
import { compileSmall } from '@/lib/designs/compile/testDesign';
import type { DesignPack } from '@/lib/designs/format';
import { layRow, stubScrolling } from '@/lib/designs/runtime/testScroll';
import type { DesignItem } from '@/lib/designs/values/types';

// A row that goes sideways (data-scroll): who can move it without a finger, and how it is read.

class QuietObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
beforeEach(() => {
    stubScrolling();
    vi.stubGlobal('IntersectionObserver', QuietObserver);
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const word = { el: 'Λέξη', en: 'Word' };
const ITEM = '<div data-item><button data-on-tap="jump" data-label="tiger"></button><b data-text="title"></b><i data-app="session-reply"></i></div>';
const LIST = `<div data-each="items">${ITEM}</div>`;
async function packOf(inside: string): Promise<DesignPack> {
    const body = `<section data-section="schedule">${inside}<div data-app="calendar"></div></section>`;
    const { pack, problems } = await compileSmall({ body, json: { texts: { schedule: { heading: word } } } });
    expect(problems).toEqual([]);
    return pack!;
}
const items: DesignItem[] = ['a', 'b'].map((id) => ({ id, texts: { title: { shown: id } } }));
const HEADING = { heading: { shown: 'Το πρόγραμμα' } };
const draw = (pack: DesignPack, { texts = HEADING, still = false, reply }: { texts?: object; still?: boolean; reply?: React.ReactNode } = {}) =>
    render(
        <DesignRoot pack={pack} urls={{}} lang="el" titleFont="Georgia" bodyFont="Georgia" still={still} editing={false}>
            <DesignSection
                pack={pack}
                urls={{}}
                name="schedule"
                id="schedule"
                values={{ texts: { ...texts }, items }}
                parts={{ 'session-reply': () => reply }}
                lang="el"
                ctx={{}}
            />
        </DesignRoot>,
    );
const row = () => document.querySelector<HTMLElement>('.dz_scroll')!;

describe('a row that scrolls', () => {
    it('can be focused, and is read by the section’s heading', async () => {
        draw(await packOf(`<h2 data-text="heading"></h2><div data-scroll>${LIST}</div>`));
        const group = screen.getByRole('group', { name: 'Το πρόγραμμα' });
        expect(group).toBe(row());
        expect(group.tabIndex).toBe(0);
    });

    it('has the name the designer gave it, when there is one', async () => {
        draw(await packOf(`<h2 data-text="heading"></h2><div data-scroll data-label="tiger">${LIST}</div>`));
        expect(row().getAttribute('aria-label')).toBe('Λέξη');
    });

    // As a group it would be a list no more.
    it('stays a list when it is one', async () => {
        const item = ITEM.replace('<div data-item>', '<li data-item>').replace(/<\/div>$/, '</li>');
        draw(await packOf(`<h2 data-text="heading"></h2><ul data-scroll data-each="items">${item}</ul>`));
        expect(screen.getByRole('list', { name: 'Το πρόγραμμα' })).toBe(row());
        expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });

    it('has no name without a heading', async () => {
        draw(await packOf(`<div data-scroll>${LIST}</div>`), { texts: {} });
        expect(row().hasAttribute('aria-label')).toBe(false);
    });
});

it('has all its pictures once the section is near, not each when it is pulled into view', async () => {
    const near: IntersectionObserverCallback[] = [];
    vi.stubGlobal(
        'IntersectionObserver',
        class extends QuietObserver {
            constructor(tell: IntersectionObserverCallback) {
                super();
                near.push(tell);
            }
        },
    );
    draw(await packOf(`<div data-scroll><img src="img/a.webp">${LIST}</div>`));
    const loading = () => row().querySelector('img')!.getAttribute('loading');
    expect(loading()).toBe('lazy');
    const entry = { target: row(), isIntersecting: true, intersectionRatio: 1 } as unknown as IntersectionObserverEntry;
    act(() => near.forEach((tell) => tell([entry], {} as IntersectionObserver)));
    expect(loading()).toBe('eager');
});

describe('the keyboard', () => {
    // The real elements' sizes: jsdom has none.
    async function drawTrain(options?: Parameters<typeof draw>[1]) {
        draw(await packOf(`<div data-scroll>${LIST}</div>`), options);
        const given = document.createElement('section');
        const { scroller } = layRow(given, { items: 5, itemWidth: 264, padding: 20, width: 390, stops: 'center' });
        for (const name of ['clientWidth', 'scrollWidth'] as const)
            Object.defineProperty(row(), name, { configurable: true, get: () => scroller[name] });
        row().scrollTo = vi.fn();
        return vi.mocked(row().scrollTo);
    }

    it('moves the row, also from a figure in it', async () => {
        const moved = await drawTrain();
        expect(fireEvent.keyDown(row(), { key: 'End' })).toBe(false);
        expect(moved).toHaveBeenLastCalledWith({ left: 970, behavior: 'smooth' });
        expect(fireEvent.keyDown(screen.getAllByRole('button')[0], { key: 'Home' })).toBe(false);
        expect(moved).toHaveBeenLastCalledWith({ left: 0, behavior: 'smooth' });
    });

    it('doesn’t glide with movement off', async () => {
        const moved = await drawTrain({ still: true });
        fireEvent.keyDown(row(), { key: 'End' });
        expect(moved).toHaveBeenLastCalledWith({ left: 970, behavior: 'instant' });
    });

    it('has all of a figure it reaches in view, and leaves the row alone for a finger', async () => {
        const moved = await drawTrain();
        const [figure] = screen.getAllByRole('button');
        const stands = (left: number) => vi.spyOn(figure, 'getBoundingClientRect').mockReturnValue(new DOMRect(left, 0, 104, 200));
        vi.spyOn(row(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 390, 467));
        for (const [name, value] of [
            ['offsetLeft', 600],
            ['offsetWidth', 104],
        ] as const)
            Object.defineProperty(figure, name, { value });
        const byKey = vi.spyOn(figure, 'matches').mockImplementation((selector) => selector === ':focus-visible');
        const reach = async (left: number) => {
            stands(left);
            fireEvent.focus(figure);
            await new Promise(requestAnimationFrame);
        };
        await reach(364);
        expect(moved).toHaveBeenLastCalledWith({ left: 457, behavior: 'smooth' });
        moved.mockClear();
        await reach(140);
        byKey.mockReturnValue(false);
        await reach(364);
        expect(moved).not.toHaveBeenCalled();
    });

    // Alt with an arrow goes back a page, and in a field the arrows move the caret.
    it('is left alone where a key means something else', async () => {
        const moved = await drawTrain({ reply: <input /> });
        expect(fireEvent.keyDown(row(), { key: 'ArrowLeft', altKey: true })).toBe(true);
        expect(fireEvent.keyDown(row(), { key: 'End', metaKey: true })).toBe(true);
        expect(fireEvent.keyDown(screen.getAllByRole('textbox')[0], { key: 'End' })).toBe(true);
        expect(fireEvent.keyDown(row(), { key: 'PageDown' })).toBe(true);
        expect(moved).not.toHaveBeenCalled();
    });
});
