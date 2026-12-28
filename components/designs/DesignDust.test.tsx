import { readFileSync } from 'node:fs';

import { cleanup, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { DesignRoot } from '@/components/designs/DesignRoot';
import { DesignSection } from '@/components/designs/DesignSection';
import { compileSmall } from '@/lib/designs/compile/testDesign';
import { HTML_TAGS } from '@/lib/designs/contract';
import type { DesignPack } from '@/lib/designs/format';

// The gold specks over a section (data-burst="dust").

class QuietObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', QuietObserver);
    vi.stubGlobal('ResizeObserver', QuietObserver);
    document.head.appendChild(document.createElement('style')).textContent = readFileSync('components/designs/design.css', 'utf8');
});
afterEach(() => {
    cleanup();
    document.head.replaceChildren();
    vi.unstubAllGlobals();
});

const word = { el: 'Λέξη', en: 'Word' };
async function packWith(marks: string): Promise<DesignPack> {
    const body = `<section data-section="invitation"${marks}><p data-text="text"></p></section>`;
    return (await compileSmall({ body, json: { texts: { invitation: { heading: word } } } })).pack!;
}
const page = (pack: DesignPack, still = false) => (
    <DesignRoot pack={pack} urls={{}} lang="el" titleFont="Georgia" bodyFont="Georgia" still={still} editing={false}>
        <DesignSection
            pack={pack}
            urls={{}}
            name="invitation"
            id="invitation"
            values={{ texts: { text: { shown: 'Ένα ποίημα' } }, items: [] }}
            lang="el"
            ctx={{}}
        />
    </DesignRoot>
);
const dust = () => document.querySelector<HTMLElement>('.dz_dust');

it('lies over the section that asks for it, and no other', async () => {
    render(page(await packWith('')));
    expect(dust()).toBeNull();
    cleanup();
    render(page(await packWith(' data-burst="dust"')));
    expect(dust()!.parentElement).toBe(document.querySelector('section'));
    expect(dust()!.querySelectorAll('i')).toHaveLength(20);
});

it('is never in the way of a finger, and never read aloud', async () => {
    render(page(await packWith(' data-burst="dust"')));
    expect(getComputedStyle(dust()!).pointerEvents).toBe('none');
    expect(dust()!.getAttribute('aria-hidden')).toBe('true');
});

// A design's "p:last-of-type" or ":last-child" still means its own (compile/selectors.ts). jsdom doesn't count those right, so
// what they reach is in check-curtain.cjs.
it('comes after the design’s own elements, and is of no kind a design can have', async () => {
    render(page(await packWith(' data-burst="dust"')));
    expect(document.querySelector('section')!.lastElementChild).toBe(dust());
    expect(HTML_TAGS).not.toContain(dust()!.localName);
    expect(dust()!.matches('.dz')).toBe(false);
});

it('isn’t drawn with movement off', async () => {
    const pack = await packWith(' data-burst="dust"');
    render(page(pack, false));
    expect(getComputedStyle(dust()!).display).not.toBe('none');
    cleanup();
    render(page(pack, true));
    expect(getComputedStyle(dust()!).display).toBe('none');
});

it('is the same on the server and in the browser', async () => {
    const complain = vi.spyOn(console, 'error').mockImplementation(() => {});
    const pack = await packWith(' data-burst="dust"');
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(page(pack));
    const drawn = dust()!.outerHTML;
    render(page(pack), { container, hydrate: true });
    expect(dust()!.outerHTML).toBe(drawn);
    expect(complain).not.toHaveBeenCalled();
    complain.mockRestore();
});
