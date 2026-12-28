import { readFileSync } from 'node:fs';

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Editor } from '@tiptap/core';
import { NextIntlClientProvider } from 'next-intl';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { DesignRoot } from '@/components/designs/DesignRoot';
import { DesignSection } from '@/components/designs/DesignSection';
import { DesignProof } from '@/components/designs/proof/DesignProof';
import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { proofDocument } from '@/components/designs/proof/proofDocument';
import { compileDesign } from '@/lib/designs/compile/compileDesign';
import { circusFiles, compileSmall, measure } from '@/lib/designs/compile/testDesign';
import type { DesignNode } from '@/lib/designs/format';
import { play } from '@/lib/designs/runtime/play';
import { type PeopleSection, peopleValues } from '@/lib/designs/values/people';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { TextStyle } from '@/lib/invitation/primitives';
import en from '@/messages/en.json';

vi.mock('@/components/designs/playpenFont', () => ({ playpenSans: { style: { fontFamily: 'Playpen Sans' } } }));
vi.mock('@/lib/designs/runtime/play', async (original) => ({ ...(await original<object>()), play: vi.fn(async () => {}) }));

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

type DrawProps = { lang?: 'el' | 'en'; editing?: boolean; still?: boolean; start?: InvitationDocument; design?: ProofDesign };
const draw = (props: DrawProps = {}, container?: HTMLElement) =>
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <DesignProof design={design} lang="el" still sections={['parents', 'godparents']} {...props} />
        </NextIntlClientProvider>,
        { container },
    );

// A small design of the parents, with one look for both.
async function parentsDesign(look: string): Promise<ProofDesign> {
    const body = `<section data-section="parents"><div class="list" data-each="people"><p data-item>${look}</p></div></section>`;
    return { ...(await compileSmall({ body })), urls: {} };
}

// The same with its parents' section drawn from these elements, as a pack that never went through the compiler could be.
async function packOf(children: DesignNode[]): Promise<ProofDesign> {
    const design = await parentsDesign('<b data-text="name"></b>');
    return { ...design, pack: { ...design.pack!, sections: { parents: { tag: 'section', children } } } };
}

const only = ({ sections }: InvitationDocument, type: PeopleSection['type']) =>
    sections.filter((section): section is PeopleSection => section.type === type);

const DESIGN_SECTION_OF = { parentsPhoto: 'parents', godparents: 'godparents' } as const;
// A guest's page that is given its sections anew, as one fed by the event is.
const guestPage = ({ pack, urls }: ProofDesign, sections: PeopleSection[]) => (
    <DesignRoot pack={pack!} urls={urls} lang="el" titleFont="Georgia" bodyFont="Georgia" still={false} editing={false}>
        {sections.map((section) => {
            const name = DESIGN_SECTION_OF[section.type];
            const values = peopleValues(section, pack!.texts[name] ?? {}, 'el', false);
            return (
                <DesignSection
                    key={section.id}
                    pack={pack!}
                    urls={urls}
                    name={name}
                    id={section.id}
                    values={values}
                    section={section}
                    lang="el"
                    ctx={{}}
                />
            );
        })}
    </DesignRoot>
);

function addSheet(path: string): CSSStyleSheet {
    const element = document.head.appendChild(document.createElement('style'));
    element.textContent = readFileSync(path, 'utf8');
    return element.sheet!;
}

// What the clean start in design.css gives an element. jsdom knows no layers, so it is looked up here.
function cleanStart(element: Element): CSSStyleDeclaration {
    const { style } = document.createElement('i');
    const [layer] = [...addSheet('components/designs/design.css').cssRules].filter((rule) => rule instanceof CSSLayerBlockRule);
    for (const rule of [...layer.cssRules] as CSSStyleRule[])
        if (element.matches(rule.selectorText)) for (const name of [...rule.style]) style.setProperty(name, rule.style.getPropertyValue(name));
    return style;
}
afterEach(() => document.head.replaceChildren());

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

    // The app's pages scroll inside <main>, which cuts the section off before the window's own margin counts.
    it('is near by what scrolls it, not by the window', () => {
        const roots: IntersectionObserverInit['root'][] = [];
        vi.stubGlobal(
            'IntersectionObserver',
            class extends QuietObserver {
                constructor(_: IntersectionObserverCallback, options?: IntersectionObserverInit) {
                    super();
                    roots.push(options?.root ?? null);
                }
            },
        );
        draw();
        expect(roots).toEqual([null, null]);
        cleanup();
        const main = document.body.appendChild(document.createElement('main'));
        main.style.overflowY = 'auto';
        Object.defineProperty(main, 'scrollHeight', { value: 5000 });
        draw({}, main);
        expect(roots.slice(2)).toEqual([main, main]);
    });

    // A style with a missing variable is dropped whole: the plain colour written beside the picture too.
    it('has "none" for a picture that isn’t there yet', async () => {
        const css = '.night { background: #10204a url(img/a.webp) center / cover }';
        const body = '<section data-section="parents" class="night"><div data-each="people"><p data-item data-text="name"></p></div></section>';
        const compiled = await compileSmall({ css, body });
        draw({ design: { ...compiled, urls: {} } });
        expect(document.querySelector<HTMLElement>('.dz_root')!.style.getPropertyValue('--p1')).toBe('none');
    });

    it('speaks the viewer’s language where the words are the design’s', () => {
        draw({ lang: 'en' });
        expect(screen.getByRole('heading', { name: 'Our troupe' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Tiger, jumps' })).toBeTruthy();
        expect(screen.getByAltText('Horse').getAttribute('src')).toBe('/design-proof/img/horse.webp');
    });

    // A <button> without a type sends the form it stands in.
    it('draws figures as buttons that send nothing', () => {
        draw();
        const figures = [...document.querySelectorAll('.dz_root button')];
        expect(figures.length).toBeGreaterThan(1);
        expect(figures.filter((figure) => figure.getAttribute('type') !== 'button')).toEqual([]);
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

    // React empties the property a choice had, and with it that part of a "font" or "margin" beside it.
    it('gets its own style back when the host takes a choice back', async () => {
        const design = await parentsDesign('<b data-text="name" style="font: 800 30px/1.2 var(--title-font); margin: 12px"></b>');
        const start = proofDocument();
        const [parents] = only(start, 'parentsPhoto');
        const chosen = { ...parents, textStyles: { 'parentA.name': { size: 40, bold: false, marginTop: 9 } } };
        const look = () => {
            const { fontSize, fontWeight, lineHeight, marginTop } = screen.getByText('Σταύρος').style;
            return [fontSize, fontWeight, lineHeight, marginTop];
        };
        const { rerender } = render(guestPage(design, [chosen]));
        expect(look()).toEqual(['40px', '400', '1.2', '9px']);
        rerender(guestPage(design, [parents]));
        expect(look()).toEqual(['30px', '800', '1.2', '12px']);
    });

    // A variable may hold several parts, so these two stay whole, and one part taken back may not take the rest along.
    it('gets a font and a margin with a variable in them back too', async () => {
        const design = await parentsDesign('<b data-text="name" style="font: 800 var(--big)/1.2 var(--title-font); margin: var(--gap) auto"></b>');
        const start = proofDocument();
        const [parents] = only(start, 'parentsPhoto');
        const page = (style?: TextStyle) => guestPage(design, [{ ...parents, textStyles: { 'parentA.name': style ?? {} } }]);
        const drawn = () => screen.getByText('Σταύρος').getAttribute('style');
        const drawnAnew = (style?: TextStyle) => {
            cleanup();
            render(page(style));
            return drawn();
        };
        const choices = [
            undefined,
            { size: 40, bold: false, marginTop: 9 },
            { size: 40, marginTop: 9 },
            { size: 40 },
            { bold: true, lineHeight: 2 },
            undefined,
        ];
        const anew = choices.map(drawnAnew);
        cleanup();
        const { rerender } = render(page());
        const changed = choices.map((style) => {
            rerender(page(style));
            return drawn();
        });
        expect(changed).toEqual(anew);
    });

    it('puts what the host chose after a style the design wrote on the text itself', async () => {
        const start = proofDocument();
        start.sections[0].textStyles = { 'parentA.name': { marginTop: 9 } };
        draw({ start, design: await parentsDesign('<b data-text="name" style="margin-top: 2px; margin: 3px"></b>') });
        expect(screen.getByText('Σταύρος').style.marginTop).toBe('9px');
        expect(screen.getByText('Σέβη').style.marginTop).toBe('3px');
    });

    // On a <span> neither would show: it has no line of its own.
    it('gives a text the host aligned or spaced a line of its own', () => {
        const start = proofDocument();
        start.sections[0].textStyles = { 'parentA.label': { align: 'right', marginTop: 40 }, 'parentB.label': { bold: true } };
        draw({ start });
        expect(cleanStart(screen.getByText('Ο μπαμπάς')).display).toBe('block');
        expect(cleanStart(screen.getByText('Η μαμά')).display).toBe('');
    });

    // jsdom draws nothing, so these only say that the limits stand. The story tries them in a browser.
    it('keeps to its own frame, and each section to its own layers', () => {
        addSheet('components/designs/design.css');
        draw();
        expect(getComputedStyle(document.querySelector('.dz_frame')!).isolation).toBe('isolate');
        // Not clip-path: it hides what hangs below the last section, and the page would still scroll down to it.
        const cut = getComputedStyle(document.querySelector('.dz_frame > .dz_cut')!);
        expect([cut.overflow, cut.marginTop, cut.paddingTop, cut.clipPath || 'none']).toEqual(['clip', '-80px', '80px', 'none']);
        const sections = [...document.querySelectorAll('.dz_root > section')];
        expect(sections.map((section) => getComputedStyle(section).isolation)).toEqual(['isolate', 'isolate']);
    });

    it('lets a finger move the page wherever it lands', async () => {
        const css = `body, .list, b, button { touch-action: none; overscroll-behavior: contain }`;
        const body = `<section data-section="parents"><div class="list" data-each="people"><p data-item><b data-text="name"></b></p></div>
            <button data-label="tiger"></button></section>`;
        draw({ design: { ...(await compileSmall({ css, body })), urls: {} } });
        // jsdom lets a later style win over an important one, so it is looked up here.
        const rules = [...addSheet('components/designs/design.css').cssRules].filter((rule) => rule instanceof CSSStyleRule);
        const kept = (part: string, name: string) => {
            const own = rules.filter((rule) => document.querySelector(part)!.matches(rule.selectorText) && rule.style.getPropertyPriority(name));
            return own.at(-1)?.style.getPropertyValue(name);
        };
        for (const part of ['.dz_root', '.dz-list', '.dz_root b', '.dz_root button']) {
            expect(kept(part, 'touch-action')).toBe(part.endsWith('button') ? 'manipulation' : 'auto');
            expect(kept(part, 'overscroll-behavior-y')).toBe('auto');
        }
    });

    it('is drawn by its own design when another one is on the page', async () => {
        const css = (color: string) => `@keyframes nod { to { color: ${color} } } h2 { color: ${color} } .list { animation: nod 1s }`;
        const compiled = await Promise.all(['red', 'blue'].map((color) => compileSmall({ css: css(color) })));
        const start = proofDocument();
        render(compiled.map((one, index) => <div key={index}>{guestPage({ ...one, urls: {} }, only(start, 'godparents'))}</div>));
        const [red, blue] = screen.getAllByRole('heading').map((heading) => getComputedStyle(heading).color);
        expect([red, blue]).toEqual(['rgb(255, 0, 0)', 'rgb(0, 0, 255)']);
        const names = [...document.querySelectorAll('.dz_frame style')].map((style) => style.textContent?.match(/@keyframes (\S+?)\{/)?.[1]);
        expect(new Set(names).size).toBe(2);
    });

    it('keeps a line break’s own classes', async () => {
        draw({ design: await parentsDesign('<b data-text="name"></b><br class="phone"><i data-text="label"></i>') });
        expect(document.querySelector('br')?.className).toBe('dz dz-phone');
    });

    it('keeps the space between two texts, and between two items', async () => {
        draw({ design: await parentsDesign('<b data-text="name"></b> <i data-text="label"></i>') });
        expect(document.querySelector('.dz-list')?.textContent).toBe('Σταύρος Ο μπαμπάς Σέβη Η μαμά');
    });

    // A label stands for everything in a button, so a name in it was never read.
    it('says the name inside a figure after what the figure is', async () => {
        const figure =
            '<button data-on-tap="jump" data-label="tiger"><b data-text="name"></b> <i data-text="label"></i><span data-decor><b data-text="name"></b></span></button>';
        const start = proofDocument();
        const [parents] = start.sections;
        if (parents.type === 'parentsPhoto') parents.data.parentB.name = parents.data.parentB.label = '';
        draw({ start, design: await parentsDesign(figure) });
        expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['Λέξη, Σταύρος, Ο μπαμπάς']);
        cleanup();
        draw({ start, editing: true, design: await parentsDesign(figure) });
        expect([...document.querySelectorAll('.dz_root button')].map((button) => button.getAttribute('aria-label'))).toEqual([
            'Λέξη, Σταύρος, Ο μπαμπάς',
            'Λέξη',
        ]);
    });

    // Every object has something called so.
    it('draws no text called "constructor", and gives no name by it', async () => {
        const nobody: DesignNode = { tag: 'b', marks: { text: 'constructor' } };
        draw({
            design: await packOf([
                nobody,
                { tag: 'div', marks: { each: 'people' }, children: [nobody] },
                { tag: 'button', marks: { label: 'constructor' } },
            ]),
        });
        expect(document.querySelector('.dz_root b')).toBeNull();
        expect(document.querySelector('.dz_root button')!.hasAttribute('aria-label')).toBe(false);
    });

    // Twenty people would be drawn 400 times, and 8,000 one level further.
    it('draws no list inside a list', async () => {
        const list = (children: DesignNode[]): DesignNode => ({ tag: 'div', marks: { each: 'people' }, children });
        const name: DesignNode = { tag: 'b', marks: { text: 'name' } };
        draw({ design: await packOf([list([{ tag: 'p', children: [name, list([name])] }])]) });
        expect(screen.getAllByText('Σταύρος')).toHaveLength(1);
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

describe('the styles around a design', () => {
    // The app writes a picture's own width and height on it, so the page keeps its place while it loads.
    it('leave a picture and a figure the size the design gives them', () => {
        draw();
        const picture = cleanStart(document.querySelector('img')!);
        expect([picture.width, picture.height]).toEqual(['auto', 'auto']);
        // Wider than its box where the design says so, over Tailwind's own 100%, and not squeezed beside a long text.
        expect(picture.maxWidth).toBe('none');
        expect(picture.minWidth).toBe('');
        expect(cleanStart(document.querySelector('button')!).minWidth).toBe('');
    });

    it('show on paper what hasn’t been scrolled to', () => {
        const rules = [...addSheet('components/designs/design.css').cssRules].flatMap((rule) =>
            rule instanceof CSSMediaRule ? [...rule.cssRules] : [rule],
        ) as CSSStyleRule[];
        const waits = rules.find(({ selectorText }) => selectorText?.includes('[data-appear]:not([data-seen])'));
        expect((waits?.parentRule as CSSMediaRule | null)?.media.mediaText).toBe('not print');
    });

    it('leave a design’s buttons out of the app’s own rules for buttons', () => {
        draw();
        const selectors = [...readFileSync('app/globals.css', 'utf8').matchAll(/^(button[^{]*?)\s*\{/gm)].map(([, selector]) => selector);
        expect(selectors.length).toBeGreaterThan(1);
        const figure = document.querySelector('.dz_root button')!;
        expect(selectors.filter((selector) => figure.matches(selector.replace(':hover', '')))).toEqual([]);
    });
});

describe('while a guest has the page open', () => {
    // The names were read before the scripts came: hidden now, they would flash and come in a second time.
    it('leaves what a page from the server already shows, and brings in the rest', () => {
        const place = document.body.appendChild(document.createElement('div'));
        const page = guestPage(design, only(proofDocument(), 'parentsPhoto'));
        place.innerHTML = renderToString(page);
        const [heading, card] = [place.querySelector('h2')!, place.querySelector('.dz-card')!];
        const box = (top: number) => () => ({ top, bottom: top + 50, left: 0, right: 100 }) as DOMRect;
        heading.getBoundingClientRect = box(40);
        card.getBoundingClientRect = box(innerHeight + 40);
        const pop = { finish: vi.fn(), effect: { getComputedTiming: () => ({ endTime: 620 }) } };
        const nod = { finish: vi.fn(), effect: { getComputedTiming: () => ({ endTime: Infinity }) } };
        const root = place.querySelector<HTMLElement>('.dz_root')!;
        root.getAnimations = () => ('seen' in heading.dataset ? [nod, pop] : []) as unknown as Animation[];
        render(page, { container: place, hydrate: true });
        expect(root.dataset.live).toBe('');
        expect([heading.dataset.seen, (card as HTMLElement).dataset.seen]).toEqual(['', undefined]);
        expect(pop.finish).toHaveBeenCalledOnce();
        expect(nod.finish).not.toHaveBeenCalled();
    });

    it('stops moving as soon as the visitor asks for less movement', () => {
        let isCalm = false;
        const told = new Set<() => void>();
        vi.stubGlobal('matchMedia', () => ({
            get matches() {
                return isCalm;
            },
            addEventListener: (_: string, tell: () => void) => told.add(tell),
            removeEventListener: (_: string, tell: () => void) => told.delete(tell),
        }));
        draw({ still: false });
        const isStill = () => document.querySelector('.dz_frame')!.classList.contains('dz_still');
        expect(isStill()).toBe(false);
        isCalm = true;
        act(() => told.forEach((tell) => tell()));
        expect(isStill()).toBe(true);
    });

    it('plays a tapped figure, and none with movement off', () => {
        draw({ still: false });
        fireEvent.click(document.querySelector('.dz_root button')!);
        expect(play).toHaveBeenCalledOnce();
        cleanup();
        draw();
        fireEvent.click(document.querySelector('.dz_root button')!);
        expect(play).toHaveBeenCalledOnce();
    });

    it('watches what comes later: one more person, and another design’s elements', async () => {
        const watched: Element[] = [];
        vi.stubGlobal(
            'IntersectionObserver',
            class {
                observe(element: Element) {
                    watched.push(element);
                }
                unobserve() {}
                disconnect() {}
            },
        );
        const body = (tag: string) =>
            `<section data-section="godparents"><div data-each="people"><${tag} class="card" data-item data-appear="pop"><b data-text="name"></b></${tag}></div></section>`;
        const [first, second] = await Promise.all(['p', 'div'].map(async (tag) => ({ ...(await compileSmall({ body: body(tag) })), urls: {} })));
        const start = proofDocument();
        const cards = () => [...document.querySelectorAll('.dz-card')];
        const { rerender } = render(guestPage(first, only(start, 'godparents')));
        expect(watched).toEqual(expect.arrayContaining(cards()));

        const more = structuredClone(start);
        const [godparents] = only(more, 'godparents');
        if (godparents.type === 'godparents') godparents.data.godparents.push({ id: 'third', name: 'Γιώργος' });
        rerender(guestPage(first, [godparents]));
        expect(cards()).toHaveLength(3);
        await waitFor(() => expect(watched).toContain(cards()[2]));

        rerender(guestPage(second, [godparents]));
        expect(cards()[0].tagName).toBe('DIV');
        await waitFor(() => expect(watched).toEqual(expect.arrayContaining(cards())));
        expect(document.querySelector<HTMLElement>('.dz_root')!.dataset.live).toBe('');
    });

    // React writes only what differs, so a new "font" would take the host's size along, and a figure would keep its old marks.
    it('draws another version of the design from the start, with what the host chose', async () => {
        const watched: Element[] = [];
        vi.stubGlobal(
            'IntersectionObserver',
            class extends QuietObserver {
                observe(element?: Element) {
                    if (element) watched.push(element);
                }
            },
        );
        const [first, second] = await Promise.all([
            parentsDesign('<b data-text="name" style="font: 800 var(--big)/1.2 var(--title-font)"></b>'),
            parentsDesign('<b data-text="name" data-appear="pop" style="font: 600 var(--small)/1.4 var(--title-font)"></b>'),
        ]);
        const [parents] = only(proofDocument(), 'parentsPhoto');
        const chosen = [{ ...parents, textStyles: { 'parentA.name': { size: 40 } } }];
        const drawn = () => screen.getByText('Σταύρος').getAttribute('style');
        render(guestPage(second, chosen));
        const anew = drawn();
        cleanup();
        const { rerender } = render(guestPage(first, chosen));
        rerender(guestPage(second, chosen));
        expect(drawn()).toBe(anew);
        await waitFor(() => expect(watched).toContain(screen.getByText('Σταύρος')));
    });

    // The looks take turns, so everybody after somebody who goes gets another one. React writes only what differs there too.
    it('draws who gets another look from the start, with what the host chose', async () => {
        const watched: Element[] = [];
        vi.stubGlobal(
            'IntersectionObserver',
            class extends QuietObserver {
                observe(element?: Element) {
                    if (element) watched.push(element);
                }
            },
        );
        const looks = `<p data-item data-appear="pop"><b data-text="name" style="font: 800 var(--big)/1.2 var(--title-font)"></b></p>
            <p data-item><b data-appear="pop" data-text="name" style="font: 600 var(--small)/1.4 var(--title-font)"></b></p>`;
        const body = `<section data-section="godparents"><div data-each="people">${looks}</div></section>`;
        const design = { ...(await compileSmall({ body })), urls: {} };
        const [godparents] = only(proofDocument(), 'godparents');
        const page = (names: string[]) => {
            const people = names.map((name) => ({ id: name, name }));
            const section = { ...godparents, textStyles: { 'godparents.Bill.name': { size: 60 } }, data: { ...godparents.data, godparents: people } };
            return guestPage(design, [section as PeopleSection]);
        };
        const drawn = () => screen.getByText('Bill').getAttribute('style');
        render(page(['Bill', 'Cleo']));
        const anew = drawn();
        cleanup();
        const { rerender } = render(page(['Anna', 'Bill', 'Cleo']));
        rerender(page(['Bill', 'Cleo']));
        expect(drawn()).toBe(anew);
        const appearing = [...document.querySelectorAll('[data-appear]')];
        expect(appearing).toHaveLength(2);
        await waitFor(() => expect(watched).toEqual(expect.arrayContaining(appearing)));
    });
});

// The styles of the whole design are on the page, and jsdom reads them all again for every letter typed.
describe('while the host edits', { timeout: 30_000 }, () => {
    const editorOf = (box: HTMLElement) => (box as HTMLElement & { editor: Editor }).editor;
    const typeInto = (box: HTMLElement, words: string) => {
        for (const letter of words) act(() => editorOf(box).view.dispatch(editorOf(box).state.tr.insertText(letter)));
    };
    const openHeading = async (name: string) => {
        fireEvent.click(screen.getByRole('button', { name }));
        const box = await screen.findByRole('textbox');
        act(() => void editorOf(box).commands.clearContent(true));
        return box;
    };

    // «Οι γονείς» and "Parents" are also what a new event starts with, where the design's own heading shows.
    it.each([
        ['el', 'Ο θίασός μας', 'Οι γονείς της Μαρίας'],
        ['el', 'Ο θίασός μας', 'Οι γονείς μου, η Μαρία και ο Γιάννης'],
        ['en', 'Our troupe', 'Parents of Maria'],
    ] as const)('lets a heading start with the app’s own words (%s, over «%s»)', async (lang, own, typed) => {
        draw({ editing: true, lang });
        const box = await openHeading(own);
        typeInto(box, typed);
        expect(box.textContent).toBe(typed);
        fireEvent.keyDown(box, { key: 'Escape' });
        expect(screen.getByRole('button', { name: typed })).toBeTruthy();
    });

    it('brings the design’s heading back when the typing is undone, or ends on the app’s own words', async () => {
        draw({ editing: true });
        const box = await openHeading('Ο θίασός μας');
        typeInto(box, 'Οι γονείς');
        expect(box.textContent).toBe('Οι γονείς');
        fireEvent.keyDown(box, { key: 'Escape' });
        const again = await openHeading('Ο θίασός μας');
        typeInto(again, 'Μαμά');
        fireEvent.keyDown(again, { key: 'z', ctrlKey: true });
        expect(again.textContent).toBe('Ο θίασός μας');
    });

    it('shows the hint of an empty name grey, not as a name', () => {
        addSheet('components/saveMyDate/editor/text/textEditing.css');
        const start = proofDocument();
        const [parents] = start.sections;
        if (parents.type === 'parentsPhoto') parents.data.parentA.name = '';
        draw({ editing: true, start });
        const hint = document.querySelector('.dz-name .smd-text-hint')!;
        expect(getComputedStyle(hint).opacity).toBe('0.45');
        expect(getComputedStyle(hint).fontSize).toContain('--smd-hint-fit');
    });

    // Drawn anew under the typing, the caret would go back to where the text was first tapped. The Theme sheet leaves a
    // text open, so another design picked there doesn't wait.
    it('draws another version of the design once the text is closed, and another design at once', async () => {
        const made = async (color: string, name: string) => ({ ...(await compileSmall({ css: `b { color: ${color} }`, json: { name } })), urls: {} });
        const [first, second, other] = await Promise.all([made('red', 'One'), made('blue', 'One'), made('green', 'Two')]);
        const page = (shown: ProofDesign) => (
            <NextIntlClientProvider locale="en" messages={en}>
                <DesignProof design={shown} lang="el" still editing />
            </NextIntlClientProvider>
        );
        const { rerender } = render(page(first));
        const name = () => document.querySelector<HTMLElement>('.dz_root b')!;
        const saved = name().textContent!;
        const color = () => getComputedStyle(name()).color;
        fireEvent.click(name());
        const box = await screen.findByRole('textbox');
        act(() => void editorOf(box).commands.setTextSelection(3));
        typeInto(box, 'ab');
        rerender(page(second));
        typeInto(screen.getByRole('textbox'), 'cd');
        expect(name().textContent).toBe(`${saved.slice(0, 3)}abcd${saved.slice(3)}`);
        expect(color()).toBe('rgb(255, 0, 0)');
        fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
        expect(color()).toBe('rgb(0, 0, 255)');

        fireEvent.click(name());
        await screen.findByRole('textbox');
        rerender(page(other));
        expect(color()).toBe('rgb(0, 128, 0)');
    });

    // The new words in the old version would also change the open text under the caret.
    it('keeps the words of the version it draws until the text is closed', async () => {
        const made = async (el: string) => {
            const texts = { parents: { heading: { el, en: el }, hint: { el, en: el } }, godparents: { heading: { el, en: el } } };
            const body =
                '<section data-section="parents"><h2 data-text="heading"></h2><p data-text="hint"></p><div data-each="people"><p data-item><b data-text="name"></b></p></div></section>';
            return { ...(await compileSmall({ body, json: { texts } })), urls: {} };
        };
        const [first, second] = [await made('Ο θίασός μας'), await made('Το τσίρκο μας')];
        const page = (shown: ProofDesign) => (
            <NextIntlClientProvider locale="en" messages={en}>
                <DesignProof design={shown} lang="el" still editing />
            </NextIntlClientProvider>
        );
        const { rerender } = render(page(first));
        const words = () => ['h2', '.dz_text-hint'].map((selector) => document.querySelector(`.dz_root ${selector}`)?.textContent);
        fireEvent.click(document.querySelector('.dz_root h2')!);
        const box = await screen.findByRole('textbox');
        act(() => void editorOf(box).commands.setTextSelection(4));
        rerender(page(second));
        expect(words()).toEqual(['Ο θίασός μας', 'Ο θίασός μας']);
        expect(editorOf(screen.getByRole('textbox')).state.selection.from).toBe(4);
        fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
        expect(words()).toEqual(['Το τσίρκο μας', 'Το τσίρκο μας']);
    });

    // In a browser a space typed inside a <button> also clicks the button.
    it('plays no figure while a name in it is typed', async () => {
        const body =
            '<section data-section="parents"><div data-each="people"><button data-item data-on-tap="jump"><b data-text="name"></b></button></div></section>';
        draw({ editing: true, still: false, design: { ...(await compileSmall({ body })), urls: {} } });
        const figure = screen.getByText('Σταύρος').closest('button')!;
        fireEvent.click(figure);
        expect(play).toHaveBeenCalledExactlyOnceWith(figure, 'jump');
        fireEvent.click(screen.getByText('Σταύρος'));
        const box = await screen.findByRole('textbox');
        fireEvent.click(box);
        fireEvent.click(figure);
        expect(play).toHaveBeenCalledOnce();
        fireEvent.keyDown(box, { key: 'Escape' });
        fireEvent.click(figure);
        expect(play).toHaveBeenCalledTimes(2);
    });

    // jsdom has no finger, so this only says that the rules stand. The story tries them in a browser.
    it('lets a tap reach a text through what the design paints over it', async () => {
        const look = '<b data-text="name"></b><i class="shine"></i><img src="img/a.webp" data-decor><button data-label="tiger"></button>';
        draw({ editing: true, design: await parentsDesign(look) });
        const rules = [...addSheet('components/saveMyDate/editor/text/textEditing.css').cssRules].filter((rule) => rule instanceof CSSStyleRule);
        const taps = (part: string, painted?: string) =>
            rules
                .filter(({ style }) => style.getPropertyPriority('pointer-events'))
                .filter(({ selectorText }) =>
                    selectorText.split(/,\s*/).some((one) => {
                        const [element, over] = one.split('::');
                        return over === painted && document.querySelector(part)!.matches(element);
                    }),
                )
                .map(({ style }) => style.getPropertyValue('pointer-events'));
        expect(taps('.dz_root b')).toEqual(['auto']);
        for (const part of ['.dz_root', '[data-dz-section]', '.dz-list'])
            for (const painted of ['before', 'after']) expect(taps(part, painted)).toEqual(['none']);
        for (const part of ['.dz-shine', '.dz_root img']) expect(taps(part)[0]).toBe('none');
        expect(taps('.dz_root button')).toEqual([]);
        expect(taps('.dz-list')).toEqual([]);
    });

    // A page stays open longest here, and what moves below the screen would slow the typing down.
    it('rests a section off screen, and starts nothing', () => {
        const told: IntersectionObserverCallback[] = [];
        const watched: Element[] = [];
        vi.stubGlobal(
            'IntersectionObserver',
            class extends QuietObserver {
                constructor(tell: IntersectionObserverCallback) {
                    super();
                    told.push(tell);
                }
                observe(element?: Element) {
                    if (element) watched.push(element);
                }
            },
        );
        draw({ editing: true, still: false });
        const root = document.querySelector<HTMLElement>('.dz_root')!;
        const godparents = root.querySelector<HTMLElement>('[data-dz-section="godparents"]')!;
        act(() =>
            told.forEach((tell) =>
                tell([{ target: godparents, isIntersecting: false } as unknown as IntersectionObserverEntry], {} as IntersectionObserver),
            ),
        );
        expect(godparents.hasAttribute('data-away')).toBe(true);
        expect(root.dataset.live).toBeUndefined();
        expect(watched.some((element) => element.matches('[data-appear], [data-on-seen]'))).toBe(false);
    });

    it('opens a name for typing with the design’s look', async () => {
        draw({ editing: true });
        fireEvent.click(screen.getByText('Σταύρος'));
        const box = await screen.findByRole('textbox');
        expect(box.textContent).toBe('Σταύρος');
        expect(box.closest('.dz-name')).not.toBeNull();
    });

    it('keeps the name a design’s styles know a text by, idle and typed in', async () => {
        draw({ editing: true, design: await parentsDesign('<b data-text="name" id="star"></b>') });
        const names = () => [...document.querySelectorAll('.dz-list b')].map(({ id }) => id);
        expect(names()).toEqual(['dz-star', 'dz-star']);
        fireEvent.click(screen.getByText('Σταύρος'));
        expect((await screen.findByRole('textbox')).id).toBe('dz-star');
        expect(names()).toEqual(['dz-star', 'dz-star']);
    });

    // The host may word it another way, like every heading (lib/designs/values/words.ts).
    it('opens a text the design brought for typing, at its own name', () => {
        draw({ editing: true });
        const text = screen.getByText('Οι πρωταγωνιστές της ημέρας. Πατήστε τους!').closest<HTMLElement>('[data-smd-text]');
        expect(text?.dataset.smdText).toMatch(/:texts\.hint$/);
    });
});
