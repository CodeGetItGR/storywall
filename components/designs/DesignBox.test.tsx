import { readFileSync } from 'node:fs';

import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DesignRoot } from '@/components/designs/DesignRoot';
import { DesignSection } from '@/components/designs/DesignSection';
import { compileSmall } from '@/lib/designs/compile/testDesign';
import type { DesignPack } from '@/lib/designs/format';
import { play } from '@/lib/designs/runtime/play';
import { throwStars } from '@/lib/designs/runtime/stars';
import type { DesignItem } from '@/lib/designs/values/types';

// What a tap opens (data-box), on a drawn page.

vi.mock('@/lib/designs/runtime/stars', () => ({ throwStars: vi.fn() }));
vi.mock('@/lib/designs/runtime/play', async (original) => ({ ...(await original<object>()), play: vi.fn(async () => {}) }));

class QuietObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', QuietObserver);
    vi.stubGlobal('ResizeObserver', QuietObserver);
    vi.mocked(throwStars).mockClear();
    vi.mocked(play).mockClear();
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const word = { el: 'Λέξη', en: 'Word' };
const BOX = '<button data-box data-label="tiger" data-burst="stars"></button>';
const PAGE = `<h2 data-text="heading"></h2><div data-each="people"><div data-item><b data-text="name"></b>${BOX}<p data-box-inside data-text="label"></p></div></div>`;
async function packOf(inside: string): Promise<DesignPack> {
    const { pack, problems } = await compileSmall({ body: `<section data-section="parents">${inside}</section>` });
    expect(problems).toEqual([]);
    return pack!;
}
const person = (name: string): DesignItem => ({ id: name, texts: { name: { shown: name }, label: { shown: `${name} λέει` } } });

type PageProps = { pack: DesignPack; people?: string[]; lang?: 'el' | 'en'; still?: boolean; editing?: boolean };
const Page = ({ pack, people = ['Σταύρος', 'Σέβη'], lang = 'el', still = false, editing = false }: PageProps) => (
    <DesignRoot pack={pack} urls={{}} lang="el" titleFont="Georgia" bodyFont="Georgia" still={still} editing={editing}>
        <DesignSection
            pack={pack}
            urls={{}}
            name="parents"
            id="parents"
            values={{ texts: { heading: { shown: word[lang] } }, items: people.map(person) }}
            lang={lang}
            ctx={{}}
        />
    </DesignRoot>
);
const open = () => [...document.querySelectorAll('.dz_box-inside[data-open]')].map((one) => one.textContent);
const said = () => screen.getAllByRole('button').map((one) => one.getAttribute('aria-expanded'));

// What design.css hides, by its own selector. jsdom would need the page's styles in its head to hide it by itself.
function hidden(): (string | null)[] {
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = readFileSync('components/designs/design.css', 'utf8');
    const rules = [...style.sheet!.cssRules].flatMap((rule) =>
        rule instanceof CSSMediaRule && rule.media.mediaText === 'not print' ? ([...rule.cssRules] as CSSStyleRule[]) : [],
    );
    style.remove();
    const closing = rules.filter(({ style: { display, opacity } }) => display === 'none' || opacity === '0').map(({ selectorText }) => selectorText);
    return [...document.querySelectorAll(closing.join())].map((one) => one.textContent);
}

describe('what a box opens', () => {
    it('is closed until its button is pressed, with a finger or the keyboard', async () => {
        render(<Page pack={await packOf(PAGE)} />);
        expect(hidden()).toEqual(['Σταύρος λέει', 'Σέβη λέει']);
        expect(said()).toEqual(['false', 'false']);
        await userEvent.click(screen.getAllByRole('button')[1]);
        expect(open()).toEqual(['Σέβη λέει']);
        expect(hidden()).toEqual(['Σταύρος λέει']);
        screen.getAllByRole('button')[0].focus();
        await userEvent.keyboard('{Enter}');
        expect(said()).toEqual(['true', 'true']);
        await userEvent.keyboard(' ');
        expect(said()).toEqual(['false', 'true']);
    });

    // Without scripts nothing could open it.
    it('shows before the page’s scripts run', async () => {
        render(<Page pack={await packOf(PAGE)} />);
        document.querySelector<HTMLElement>('.dz_root')!.removeAttribute('data-live');
        expect(hidden()).toEqual([]);
    });

    it('stays open when somebody is added in front, and when the language changes', async () => {
        const pack = await packOf(PAGE);
        const { rerender } = render(<Page pack={pack} />);
        await userEvent.click(screen.getAllByRole('button')[1]);
        await act(async () => rerender(<Page pack={pack} people={['Ελένη', 'Σταύρος', 'Σέβη']} />));
        await act(async () => rerender(<Page pack={pack} people={['Ελένη', 'Σταύρος', 'Σέβη']} lang="en" />));
        expect(screen.getByRole('heading').textContent).toBe('Word');
        expect(open()).toEqual(['Σέβη λέει']);
        expect(said()).toEqual(['false', 'false', 'true']);
        expect(hidden()).toEqual(['Ελένη λέει', 'Σταύρος λέει']);
    });

    it('opens and closes with movement off too, without stars, and what appears shows', async () => {
        const pack = await packOf(PAGE.replace('<h2 ', '<h2 data-appear="pop" '));
        const { unmount } = render(<Page pack={pack} />);
        expect(hidden()[0]).toBe('Λέξη');
        unmount();
        render(<Page pack={pack} still />);
        expect(hidden()).toEqual(['Σταύρος λέει', 'Σέβη λέει']);
        await userEvent.click(screen.getAllByRole('button')[0]);
        expect(open()).toEqual(['Σταύρος λέει']);
        expect(throwStars).not.toHaveBeenCalled();
        await userEvent.click(screen.getAllByRole('button')[0]);
        expect(open()).toEqual([]);
    });

    it.each([false, true])('is all open while the host edits, whatever is tapped, and closed after (movement off: %s)', async (still) => {
        const pack = await packOf(PAGE);
        const { rerender } = render(<Page pack={pack} still={still} editing />);
        const both = ['Σταύρος λέει', 'Σέβη λέει'];
        expect(open()).toEqual(both);
        await userEvent.click(screen.getAllByRole('button')[0]);
        expect([open(), hidden()]).toEqual([both, []]);
        expect(throwStars).not.toHaveBeenCalled();
        rerender(<Page pack={pack} still={still} />);
        expect([open(), hidden()]).toEqual([[], both]);
    });

    it('opens what a figure stands on, and the figure still plays', async () => {
        const pack = await packOf(PAGE.replace('data-box ', 'data-box data-on-tap="jump" '));
        render(<Page pack={pack} />);
        await userEvent.click(screen.getAllByRole('button')[0]);
        expect(open()).toEqual(['Σταύρος λέει']);
        expect(play).toHaveBeenCalledExactlyOnceWith(screen.getAllByRole('button')[0], 'jump');
    });
});
