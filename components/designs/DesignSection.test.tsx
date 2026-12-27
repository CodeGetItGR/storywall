import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { DesignProof } from '@/components/designs/proof/DesignProof';
import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { proofDocument } from '@/components/designs/proof/proofDocument';
import { compileDesign } from '@/lib/designs/compile/compileDesign';
import { circusFiles, compileSmall, measure } from '@/lib/designs/compile/testDesign';
import type { InvitationDocument } from '@/lib/invitation/document';
import en from '@/messages/en.json';

vi.mock('@/components/designs/proof/proofFont', () => ({ proofFont: { style: { fontFamily: 'Playpen Sans' } } }));

let design: ProofDesign;
beforeAll(async () => {
    const compiled = await compileDesign(circusFiles(), { measure });
    design = { ...compiled, urls: Object.fromEntries(Object.entries(compiled.files).map(([id, path]) => [id, `/design-proof/${path}`])) };
});

class QuietObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', QuietObserver);
    vi.stubGlobal('ResizeObserver', QuietObserver);
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});

afterEach(cleanup);

const draw = (props: { lang?: 'el' | 'en'; editing?: boolean; start?: InvitationDocument; design?: ProofDesign } = {}) =>
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <DesignProof design={design} lang="el" still {...props} />
        </NextIntlClientProvider>,
    );

// A small design of the parents, with one look for both.
async function parentsDesign(look: string): Promise<ProofDesign> {
    const body = `<section data-section="parents"><div class="list" data-each="people"><p data-item>${look}</p></div></section>`;
    return { ...(await compileSmall({ body })), urls: {} };
}

describe('a designed section', () => {
    it('shows the event’s own names and the design’s heading', () => {
        draw();
        expect(screen.getByRole('heading', { name: 'Ο θίασός μας' })).toBeTruthy();
        expect(screen.getByText('Σταύρος').className).toContain('dz-name');
        expect(screen.getByText('Ο μπαμπάς')).toBeTruthy();
    });

    // So "section + section" and "body > section" mean what they do in the designer's page, and "div" isn't the outer element.
    it('stands right inside the outer element, which is none of the design’s own', () => {
        draw();
        expect(document.querySelectorAll('.dz_root > section.dz')).toHaveLength(2);
        expect(document.querySelector('.dz_root')?.classList.contains('dz')).toBe(false);
    });

    it('gets its pictures once it is near the screen', () => {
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
        draw();
        const picture = () => document.querySelector<HTMLElement>('[data-dz-section="parents"]')!.style.getPropertyValue('--p1');
        expect(picture()).toBe('');
        act(() => near.forEach((tell) => tell([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)));
        expect(picture()).toContain('/design-proof/img/');
    });

    it('speaks the viewer’s language where the words are the design’s', () => {
        draw({ lang: 'en' });
        expect(screen.getByRole('heading', { name: 'Our troupe' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Tiger, jumps' })).toBeTruthy();
        expect(screen.getByAltText('Horse').getAttribute('src')).toBe('/design-proof/img/horse.webp');
    });

    it('takes the looks in turns, and numbers the items', () => {
        const start = proofDocument();
        const godparents = start.sections[1];
        if (godparents.type === 'godparents') godparents.data.godparents.push({ id: 'third', name: 'Γιώργος' });
        draw({ start });
        const cards = [...document.querySelectorAll<HTMLElement>('[data-dz-section="godparents"] .dz-card')];
        expect(cards.map((card) => card.querySelector('button')?.getAttribute('aria-label'))).toEqual([
            'Ελέφαντας, πηδάει',
            'Λιοντάρι, πετάει το καπέλο',
            'Ελέφαντας, πηδάει',
        ]);
        expect(cards.map((card) => card.style.getPropertyValue('--i'))).toEqual(['0', '1', '2']);
        expect(cards[0].parentElement?.style.getPropertyValue('--count')).toBe('3');
    });

    it('puts what the host chose for a text on top of the design', () => {
        const start = proofDocument();
        start.sections[0].textStyles = { 'parentA.name': { size: 40, color: '#123456' } };
        draw({ start });
        expect(screen.getByText('Σταύρος').getAttribute('style')).toBe('font-size: 40px; color: rgb(18, 52, 86);');
        expect(screen.getByText('Σέβη').getAttribute('style')).toBeNull();
    });

    it('puts what the host chose after a style the design wrote on the text itself', async () => {
        const start = proofDocument();
        start.sections[0].textStyles = { 'parentA.name': { marginTop: 9 } };
        draw({ start, design: await parentsDesign('<b data-text="name" style="margin-top: 2px; margin: 3px"></b>') });
        expect(screen.getByText('Σταύρος').style.marginTop).toBe('9px');
        expect(screen.getByText('Σέβη').style.marginTop).toBe('3px');
    });

    it('keeps the space between two texts, and between two items', async () => {
        draw({ design: await parentsDesign('<b data-text="name"></b> <i data-text="label"></i>') });
        expect(document.querySelector('.dz-list')?.textContent).toBe('Σταύρος Ο μπαμπάς Σέβη Η μαμά');
    });

    it('draws no list and no text with nothing in it', () => {
        const start = proofDocument();
        const [parents] = start.sections;
        if (parents.type === 'parentsPhoto') {
            parents.data.parentsTitle = '';
            parents.data.parentA.name = '';
            parents.data.parentB.name = '';
        }
        draw({ start });
        const sheet = document.querySelector('[data-dz-section="parents"]')!;
        expect(sheet.querySelector('h2')).toBeNull();
        expect(sheet.querySelector('.dz-cast')).toBeNull();
    });
});

it('keeps a decoration away from screen readers, with its description', async () => {
    const compiled = await compileSmall({
        body: '<section data-section="godparents"><img src="img/a.webp" data-decor><div data-each="people"><b data-item data-text="name"></b></div></section>',
    });
    const [id] = Object.keys(compiled.files);
    draw({ design: { ...compiled, urls: { [id]: '/a.webp' } } });
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByAltText('Λέξη').getAttribute('aria-hidden')).toBe('true');
});

describe('while the host edits', () => {
    it('opens a name for typing with the design’s look', async () => {
        draw({ editing: true });
        fireEvent.click(screen.getByText('Σταύρος'));
        const box = await screen.findByRole('textbox');
        expect(box.textContent).toBe('Σταύρος');
        expect(box.closest('.dz-name')).not.toBeNull();
    });

    it('keeps a text only the design has out of reach', () => {
        draw({ editing: true });
        expect(screen.getByText('Οι πρωταγωνιστές της ημέρας. Πατήστε τους!').closest('.smd-text')).toBeNull();
    });
});
