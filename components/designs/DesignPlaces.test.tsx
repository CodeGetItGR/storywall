import { readFileSync } from 'node:fs';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DesignSection } from '@/components/designs/DesignSection';
import { PartFrame } from '@/components/designs/parts/PartFrame';
import type { DesignParts } from '@/components/designs/parts/parts';
import { proofDocument } from '@/components/designs/proof/proofDocument';
import { compileSmall } from '@/lib/designs/compile/testDesign';
import { DESIGN_SECTIONS, type DesignSectionName } from '@/lib/designs/contract';
import type { DesignNode, DesignPack } from '@/lib/designs/format';
import { type PeopleSection, peopleValues } from '@/lib/designs/values/people';
import type { DesignedSection, DesignItem, DesignText, DesignValues } from '@/lib/designs/values/types';
import type { TextRenderer } from '@/lib/invitation/textEditing';

// Every kind of place an element can be: a photo, a part the app draws, one that is only there sometimes, a drawing,
// and an item that gets the look of its own kind.

class QuietObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
beforeEach(() => vi.stubGlobal('IntersectionObserver', QuietObserver));
afterEach(cleanup);

const words = { el: 'Λέξη', en: 'Word' };
const numbered = { el: '{n}', en: '{n}' };
const game = { start: words, again: words, result: numbered, resultOne: words, record: numbered };
const texts = { ...Object.fromEntries(DESIGN_SECTIONS.map((name) => [name, { hint: words }])), game: { hint: words, ...game } };
const PHOTO = { url: '/photo.webp', alt: 'Ο Ευάγγελος' };
const says = (all: Record<string, string>): Record<string, DesignText> =>
    Object.fromEntries(Object.entries(all).map(([name, shown]) => [name, { shown }]));
const item = (id: string, more: Partial<DesignItem> = {}): DesignItem => ({ id, texts: says({ name: id, sessions: '' }), ...more });

async function packOf(name: DesignSectionName, inside: string): Promise<DesignPack> {
    const { pack, problems } = await compileSmall({ body: `<section data-section="${name}">${inside}</section>`, json: { texts } });
    expect(problems).toEqual([]);
    return pack!;
}

type Drawn = { values?: Partial<DesignValues>; parts?: DesignParts; section?: DesignedSection; renderText?: TextRenderer };
const sectionOf = (pack: DesignPack, name: DesignSectionName, { values, parts, section, renderText }: Drawn = {}) => (
    <DesignSection
        pack={pack}
        urls={{}}
        name={name}
        id="section-1"
        values={{ texts: {}, items: [], ...values }}
        parts={parts}
        section={section}
        lang="el"
        ctx={{ renderText }}
    />
);
const draw = (pack: DesignPack, name: DesignSectionName, drawn?: Drawn) => render(sectionOf(pack, name, drawn));
const drawPage = async (name: DesignSectionName, inside: string, drawn?: Drawn) => draw(await packOf(name, inside), name, drawn);

const COVER = '<h1 data-text="title"></h1><p data-text="date"></p>';
const one = (selector: string) => document.querySelector<HTMLElement>(selector);

// What the clean start in design.css says about an element. jsdom knows no layers and lays nothing out, so a test of this
// only says that the styles are there.
function cleanStart(): (selector: string, name: string) => string | undefined {
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = readFileSync('components/designs/design.css', 'utf8');
    const layers = [...style.sheet!.cssRules].filter((rule) => rule instanceof CSSLayerBlockRule);
    style.remove();
    const rules = layers.flatMap((layer) => [...layer.cssRules] as CSSStyleRule[]);
    return (selector, name) =>
        rules.findLast((rule) => one(selector)!.matches(rule.selectorText) && rule.style.getPropertyValue(name))?.style.getPropertyValue(name);
}

describe('a photo', () => {
    const PAGE = `${COVER}<div class="portrait" data-photo="photo"></div><i class="instead" data-unless="photo"></i>`;

    it('fills its place, with its own alt text', async () => {
        await drawPage('cover', PAGE, { values: { photo: PHOTO } });
        const photo = one('.dz-portrait > img.dz_photo')!;
        expect([photo.getAttribute('src'), photo.getAttribute('alt'), photo.getAttribute('loading')]).toEqual([PHOTO.url, PHOTO.alt, 'lazy']);
        // The design's own styles for its pictures don't mean this one.
        expect(photo.classList.contains('dz')).toBe(false);
        expect(one('.dz-instead')).toBeNull();
    });

    // In a plain box a tall photo makes its element taller than its aspect-ratio, in Chrome and in Safari.
    it('takes the size and the corners of its element', async () => {
        await drawPage('cover', PAGE, { values: { photo: PHOTO } });
        const styleOf = cleanStart();
        expect(['display', 'min-width', 'min-height'].map((name) => styleOf('.dz-portrait', name))).toEqual(['grid', '0px', '0px']);
        expect(['width', 'height', 'object-fit', 'border-radius'].map((name) => styleOf('.dz-portrait > img', name))).toEqual([
            '100%',
            '100%',
            'cover',
            'inherit',
        ]);
    });

    // The inside of a border is less round than its outside, so with the element's own corners alone what is behind shows
    // between the border and the photo.
    it('has the corners of the inside of a border', async () => {
        await drawPage('cover', PAGE, { values: { photo: PHOTO } });
        const styleOf = cleanStart();
        expect(['box-sizing', 'place-self', 'border-bottom-width', 'border-bottom-color'].map((name) => styleOf('.dz-portrait > img', name))).toEqual(
            ['content-box', 'center', 'inherit', 'transparent'],
        );
    });

    it('leaves its place to what the design draws instead', async () => {
        await drawPage('cover', PAGE);
        expect(one('.dz-portrait')).toBeNull();
        expect(one('.dz-instead')).not.toBeNull();
    });

    it('is each person’s own', async () => {
        const look = '<div data-item><b data-text="name"></b><div data-photo="photo"></div><i class="instead" data-unless="photo"></i></div>';
        await drawPage('parents', `<div data-each="people">${look}</div>`, {
            // The section's is nobody's.
            values: { photo: PHOTO, items: [item('Σταύρος'), item('Σέβη', { photo: { url: '/sevi.webp', alt: 'Η Σέβη' } })] },
        });
        const [first, second] = document.querySelectorAll('.dz_item');
        expect([first.querySelector('img'), first.querySelector('.dz-instead')]).toEqual([null, expect.anything()]);
        expect([second.querySelector('img')?.alt, second.querySelector('.dz-instead')]).toEqual(['Η Σέβη', null]);
    });
});

describe('a part the app draws', () => {
    it('stands in its place, where a design’s styles can dress it', async () => {
        await drawPage('gift', '<div class="bank" data-app="gift-details"></div>', {
            parts: { 'gift-details': () => <p data-part="message">GR00</p> },
        });
        expect(one('.dz-bank.dz_part > [data-part="message"]')?.textContent).toBe('GR00');
    });

    // It is measured, so nothing around it can take a width from it: in a centred column it would have none at all.
    it('makes what holds it as wide as there is room, when it is measured', async () => {
        const inside = '<div class="panel"><b class="beside"></b><div class="bank" data-app="gift-details"></div></div>';
        await drawPage('gift', inside, { parts: { 'gift-details': () => <PartFrame>GR00</PartFrame> } });
        const styleOf = cleanStart();
        expect(['.dz-panel', '.dz-bank', '.dz-beside'].map((selector) => styleOf(selector, 'width'))).toEqual(['stretch', 'stretch', undefined]);
        cleanup();
        // A link or a button alone keeps the size of its words.
        await drawPage('gift', inside, { parts: { 'gift-details': () => <a href="#reply">RSVP</a> } });
        expect(['.dz-panel', '.dz-bank'].map((selector) => styleOf(selector, 'width'))).toEqual([undefined, undefined]);
    });

    it('is drawn for each item', async () => {
        const look = '<div data-item><b data-text="name"></b><i data-text="sessions"></i><div data-app="map"></div></div>';
        await drawPage('places', `<div data-each="items">${look}</div>`, {
            values: { items: [item('chapel'), item('garden')] },
            parts: { map: (place) => (place?.id === 'garden' ? <a href="#map">{place.id}</a> : null) },
        });
        expect([...document.querySelectorAll('.dz_item')].map((place) => place.querySelector('.dz_app-map')?.textContent)).toEqual([
            undefined,
            'garden',
        ]);
    });

    it.each<[string, DesignParts | undefined]>([
        ['null', { 'gift-details': () => null }],
        ['nothing', { 'gift-details': () => undefined }],
        ['false', { 'gift-details': () => false }],
        ['no such part', {}],
        ['no parts at all', undefined],
    ])('takes no room when it has nothing to show: %s', async (_, parts) => {
        await drawPage('gift', '<div data-app="gift-details"></div>', { parts });
        expect(one('.dz_section')!.childElementCount).toBe(0);
    });

    // Every object has something called so, and React throws on what that gives.
    it('is never one called "constructor"', async () => {
        const pack = await packOf('gift', '<div data-app="gift-details"></div>');
        const strange: DesignNode = { tag: 'section', children: [{ tag: 'div', classes: ['dz-odd'], marks: { app: 'constructor' } }] };
        draw({ ...pack, sections: { gift: strange } }, 'gift', { parts: {} });
        expect(one('.dz-odd')).toBeNull();
    });
});

describe('what is only there sometimes', () => {
    const asks = (name: string) => `<i class="if" data-if="${name}"></i><i class="unless" data-unless="${name}"></i>`;
    // Which of the two is there.
    const shown = (within: ParentNode = document) => ['if', 'unless'].filter((which) => within.querySelector(`.dz-${which}`)).join();

    it.each<[string, Partial<DesignValues>, string]>([
        ['a text with words', { texts: says({ place: 'Κτήμα' }) }, 'if'],
        ['a blank text', { texts: says({ place: ' \n' }) }, 'unless'],
        ['no text', {}, 'unless'],
        // For guests, where it is saved says nothing.
        ['a blank text the host could type in', { texts: { place: { shown: '', path: 'place' } } }, 'unless'],
    ])('follows %s', async (_, values, which) => {
        await drawPage('cover', COVER + asks('place'), { values });
        expect(shown()).toBe(which);
    });

    it('follows a list, and what is true right now', async () => {
        const look = '<p data-item><b data-text="text"></b></p>';
        const wishes = await packOf(
            'wishes',
            `${asks('items')}<div data-each="items">${look}</div><i data-app="wish-form"></i><i data-app="wish-links"></i>`,
        );
        draw(wishes, 'wishes');
        expect(shown()).toBe('unless');
        cleanup();
        draw(wishes, 'wishes', { values: { items: [item('a')] } });
        expect(shown()).toBe('if');
        cleanup();
        const area = '<div data-game="tap"><button data-item data-label="tiger"></button></div>';
        const pack = await packOf('game', `${asks('playing')}${area}<p data-text="result"></p><div data-app="game-start"></div>`);
        draw(pack, 'game', { values: { flags: [] } });
        expect(shown()).toBe('unless');
        cleanup();
        draw(pack, 'game', { values: { flags: ['playing'] } });
        expect(shown()).toBe('if');
    });

    it('asks an item about itself first, and then about the design’s own texts', async () => {
        const look = (asked: string) => `<div data-each="people"><div data-item><b data-text="name"></b>${asks(asked)}</div></div>`;
        const items = [item('Σταύρος', { texts: says({ name: 'Σταύρος', label: '' }) })];
        for (const people of [items, [item('Σταύρος')]]) {
            await drawPage('parents', look('label'), { values: { texts: says({ label: 'Λέξη' }), items: people } });
            expect(shown()).toBe('unless');
            cleanup();
        }
        await drawPage('parents', look('hint'), { values: { texts: says({ hint: 'Λέξη' }), items } });
        expect(shown()).toBe('if');
    });

    // A frame around an empty text is where the host types it.
    it('is there for a text the host can type in, and not for a blank one nobody can', async () => {
        const start = proofDocument();
        const [parents] = start.sections as PeopleSection[];
        if (parents.type === 'parentsPhoto') parents.data.parentA.label = '';
        const pack = await packOf(
            'parents',
            `<div data-each="people"><p data-item><b data-text="name"></b>${asks('label')}</p></div>${asks('hint')}`,
        );
        const values = { ...peopleValues(parents, {}, 'el', true), texts: says({ hint: '' }) };
        const renderText: TextRenderer = ({ value }) => value;
        const drawn = () => [...document.querySelectorAll('.dz_item, .dz_section')].map((place) => shown(place));
        draw(pack, 'parents', { values, section: parents, renderText });
        // The section, whose own hint is blank, then the two parents.
        expect(document.querySelectorAll('.dz_section > .dz-if')).toHaveLength(0);
        expect(drawn().slice(1)).toEqual(['if', 'if']);
        cleanup();
        draw(pack, 'parents', { values, section: parents });
        expect(drawn().slice(1)).toEqual(['unless', 'if']);
    });

    it('can be a text, a picture, a list and a whole section', async () => {
        const inside = `${COVER}<b class="text" data-text="hint" data-if="place"></b><img src="img/a.webp" data-if="place">`;
        const pack = await packOf('cover', inside);
        const values = { texts: says({ title: 'Ευάγγελος', hint: 'Λέξη' }) };
        draw(pack, 'cover', { values });
        expect([one('.dz-text'), one('img')]).toEqual([null, null]);
        cleanup();
        draw(pack, 'cover', { values: { texts: { ...values.texts, ...says({ place: 'Κτήμα' }) } } });
        expect([one('.dz-text')?.textContent, one('img')?.getAttribute('alt')]).toEqual(['Λέξη', 'Λέξη']);
        cleanup();
        const whole = { ...pack.sections.cover!, marks: { if: 'photo' } };
        draw({ ...pack, sections: { cover: whole } }, 'cover', { values });
        expect(one('section')).toBeNull();
    });
});

describe('the look of an item', () => {
    const look = (name: string, kind = '') =>
        `<div class="${name}" data-item="${kind}"><b data-text="name"></b><i data-text="sessions"></i><i data-app="map"></i></div>`;
    const looks = (...all: string[]) => `<div data-each="items">${all.join('')}</div>`;
    const drawn = () => [...document.querySelectorAll('.dz_item')].map(({ classList }) => classList[1].slice(3));

    it('is the one of its kind, and any other place takes the plain one', async () => {
        await drawPage('places', looks(look('any'), look('party', 'reception'), look('chapel', 'ceremony')), {
            values: { items: [item('a', { kind: 'ceremony' }), item('b', { kind: 'welcome' }), item('c', { kind: 'reception' })] },
        });
        expect(drawn()).toEqual(['chapel', 'any', 'party']);
        expect([...document.querySelectorAll<HTMLElement>('.dz_item')].map((place) => place.style.getPropertyValue('--i'))).toEqual(['0', '1', '2']);
    });

    // The turns are counted among them alone, or two in a row would look the same.
    it('takes turns only among those without one of their own', async () => {
        const kinds = [undefined, 'ceremony', undefined, 'welcome', undefined];
        await drawPage('places', looks(look('one'), look('chapel', 'ceremony'), look('two')), {
            values: { items: kinds.map((kind, index) => item(`${index}`, { kind })) },
        });
        expect(drawn()).toEqual(['one', 'chapel', 'two', 'one', 'two']);
    });

    it('is drawn from the start when it becomes another one', async () => {
        const pack = await packOf('places', looks(look('any'), look('chapel', 'ceremony')));
        const page = (kind?: string) => sectionOf(pack, 'places', { values: { items: [item('a', { kind })] } });
        const { rerender } = render(page());
        const before = one('.dz_item');
        rerender(page());
        expect(one('.dz_item')).toBe(before);
        rerender(page('ceremony'));
        expect(one('.dz_item')).not.toBe(before);
        expect(drawn()).toEqual(['chapel']);
    });

    it('says what is happening now and what was just sent', async () => {
        await drawPage(
            'wishes',
            '<div data-each="items"><p data-item data-text="text"></p></div><i data-app="wish-form"></i><i data-app="wish-links"></i>',
            {
                values: {
                    items: [{ now: true }, { fresh: true }, {}].map((more, index) =>
                        item(`${index}`, { texts: says({ text: 'Να γελάς!' }), ...more }),
                    ),
                },
            },
        );
        expect([...document.querySelectorAll('.dz_item')].map((wish) => [wish.hasAttribute('data-now'), wish.hasAttribute('data-new')])).toEqual([
            [true, false],
            [false, true],
            [false, false],
        ]);
    });

    it('can be a photo itself', async () => {
        await drawPage('photos', '<div data-each="items"><div class="peg" data-item data-photo="photo"></div></div>', {
            values: { items: [item('a', { photo: PHOTO }), item('b', { photo: PHOTO })] },
        });
        const pegs = [...document.querySelectorAll<HTMLElement>('.dz-peg')];
        expect(pegs.map((peg) => [peg.style.getPropertyValue('--i'), peg.querySelector('img')?.alt])).toEqual([
            ['0', PHOTO.alt],
            ['1', PHOTO.alt],
        ]);
    });
});

describe('a drawing', () => {
    const drawing = (mark: string) =>
        `${COVER}<svg class="kite" viewBox="0 0 10 10" ${mark}>
            <g class="tail"> <path d="M0 0h9" stroke="#fff" stroke-width="2" style="opacity: 0.5"/> </g>
            <circle cx="5" cy="5" r="4" fill="red"/>
        </svg>`;

    it('is drawn as it was written, and says what it is', async () => {
        await drawPage('cover', drawing('data-label="tiger"'));
        const svg = screen.getByRole('img', { name: 'Λέξη' });
        expect([svg.namespaceURI, svg.getAttribute('viewBox')]).toEqual(['http://www.w3.org/2000/svg', '0 0 10 10']);
        const path = svg.querySelector('g.dz-tail > path')!;
        expect(['d', 'stroke', 'stroke-width', 'style'].map((name) => path.getAttribute(name))).toEqual(['M0 0h9', '#fff', '2', 'opacity: 0.5;']);
        expect(svg.querySelector('circle')?.getAttribute('r')).toBe('4');
        expect(svg.hasAttribute('aria-hidden')).toBe(false);
    });

    it('is kept from screen readers when it only decorates', async () => {
        await drawPage('cover', drawing('data-decor'));
        const svg = document.querySelector('svg')!;
        expect(['role', 'aria-label', 'aria-hidden', 'focusable'].map((name) => svg.getAttribute(name))).toEqual([null, null, 'true', 'false']);
    });

    it('only comes with what it asks for', async () => {
        await drawPage('cover', drawing('data-decor data-if="place"'));
        expect(document.querySelector('svg')).toBeNull();
    });
});

// All that is read of a button is its label, so what stands in it is said there too, and nothing else.
it('says in a button’s name only what is drawn in it', async () => {
    const button = `<button data-label="tiger"><b data-text="title"></b><i data-if="place"><b data-text="hint"></b></i><span data-photo="photo"></span></button>`;
    const pack = await packOf('cover', COVER + button);
    const values = { texts: says({ title: 'Ευάγγελος', hint: 'κρυφό' }) };
    draw(pack, 'cover', { values });
    expect(one('button')?.getAttribute('aria-label')).toBe('Λέξη, Ευάγγελος');
    cleanup();
    draw(pack, 'cover', { values: { texts: { ...values.texts, ...says({ place: 'Κτήμα' }) }, photo: PHOTO } });
    expect(one('button')?.getAttribute('aria-label')).toBe('Λέξη, Ευάγγελος, κρυφό, Ο Ευάγγελος');
});

it('draws a section by its name, with the id it is saved by', async () => {
    const pack = await packOf('invitation', '<p data-text="text"></p>');
    draw(pack, 'invitation', { values: { texts: says({ text: 'Ελάτε!' }) } });
    expect(one('section')?.dataset).toMatchObject({ dzSection: 'invitation', sectionId: 'section-1' });
    expect(one('section')?.textContent).toBe('Ελάτε!');
    cleanup();
    // A section the design doesn't draw.
    draw(pack, 'gift');
    expect(one('section')).toBeNull();
});
