import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fitTexts } from '@/lib/designs/runtime/fit';

// jsdom has no layout, so a test says how wide the column is, and that a letter is half as wide as it is high.
const LETTER = 0.5;
let column = 300;
const size = (element: Element) => parseFloat(getComputedStyle(element).fontSize);
const wordsOf = (element: Element) => (element.textContent ?? '').split(/\s+/);

class FakeResizeObserver {
    static all: FakeResizeObserver[] = [];
    watched = new Set<Element>();
    constructor(readonly tell: () => void) {
        FakeResizeObserver.all.push(this);
    }
    observe = (element: Element) => void this.watched.add(element);
    unobserve = (element: Element) => void this.watched.delete(element);
    disconnect = () => this.watched.clear();
}
const resize = (width: number) => {
    column = width;
    for (const observer of FakeResizeObserver.all) if (observer.watched.size) observer.tell();
    return new Promise(requestAnimationFrame);
};

class FakeFonts extends EventTarget {
    all: Pick<FontFace, 'status' | 'loaded'>[] = [];
    forEach = (each: (font: Pick<FontFace, 'status' | 'loaded'>) => void) => this.all.forEach(each);
}
let fonts: FakeFonts;
let root: HTMLElement;
let stop = () => {};
const text = () => root.querySelector<HTMLElement>('.dz_fit')!;
const start = (inside: string) => {
    root.innerHTML = inside;
    stop = fitTexts(root);
    return text();
};
const changed = () => new Promise((done) => setTimeout(done));
const nextFrame = async () => {
    await changed();
    await new Promise(requestAnimationFrame);
};

beforeEach(() => {
    column = 300;
    FakeResizeObserver.all = [];
    fonts = new FakeFonts();
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    Object.defineProperty(document, 'fonts', { configurable: true, value: fonts });
    // The two widths it asks for: the longest word's, and the room there is.
    const real = getComputedStyle;
    const last = new WeakMap<Element, string>();
    vi.stubGlobal('getComputedStyle', (element: HTMLElement) => {
        const style = real(element);
        return new Proxy(style, {
            get(target, name) {
                // What design.css says of it: jsdom reads no variable there, and lets an element's own style win.
                let fontSize = element.dataset.smaller === undefined ? target.fontSize : element.style.getPropertyValue('--dz-smaller');
                // With a transition a new size is still the one before, unless it is being measured (design.css).
                if (element.matches('.slow') && element.dataset.measure === undefined) fontSize = last.get(element) ?? fontSize;
                last.set(element, fontSize);
                if (name === 'fontSize') return fontSize;
                if (name !== 'width') return Reflect.get(target, name) as unknown;
                const longest = Math.max(...wordsOf(element).map((word) => word.length)) * LETTER * parseFloat(fontSize);
                const around = (parseFloat(target.paddingLeft) || 0) + (parseFloat(target.paddingRight) || 0);
                return `${element.dataset.measure === 'word' ? longest + around : column}px`;
            },
        });
    });
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.textContent = '.name { font-size: 60px }';
    root = document.body.appendChild(document.createElement('div'));
});

afterEach(() => {
    stop();
    stop = () => {};
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document, 'fonts');
    document.body.replaceChildren();
    document.head.replaceChildren();
});

describe('a text that fits its place', () => {
    it('gets smaller until its longest word fits', () => {
        const name = start('<h1 class="name dz_fit">Κωνσταντίνος Άρης</h1>');
        // 12 letters
        expect(size(name)).toBeCloseTo(50, 1);
        expect(size(name) * LETTER * 12).toBeLessThanOrEqual(300);
    });

    it('is left as it is when it fits already', () => {
        const name = start('<h1 class="name dz_fit">Άρης</h1>');
        expect(name.outerHTML).toBe('<h1 class="name dz_fit">Άρης</h1>');
    });

    it('never gets smaller than half', () => {
        expect(size(start('<h1 class="name dz_fit">Παπαδημητρακοπουλοπούλου</h1>'))).toBe(30);
    });

    it('starts from the size the host chose, and leaves that alone', async () => {
        const name = start('<h1 class="name dz_fit" style="font-size: 80px; color: red">Κωνσταντίνος</h1>');
        expect(size(name)).toBeCloseTo(50, 1);
        expect([name.style.fontSize, name.style.color]).toEqual(['80px', 'red']);
        name.style.fontSize = '20px';
        await changed();
        expect(size(name)).toBe(20);
        name.style.fontSize = '';
        await changed();
        expect(size(name)).toBeCloseTo(50, 1);
    });

    it('is measured again when the width changes, and forgets it was ever smaller', async () => {
        const name = start('<h1 class="name dz_fit">Κωνσταντίνος</h1>');
        await resize(240);
        expect(size(name)).toBeCloseTo(40, 1);
        await resize(700);
        expect(name.outerHTML).toBe('<h1 class="name dz_fit">Κωνσταντίνος</h1>');
    });

    it('is measured again when its words change, as while it is typed', async () => {
        const name = start('<h1 class="name dz_fit">Κωνσταντίνος</h1>');
        name.firstChild!.nodeValue = 'Κώστας';
        await changed();
        expect(size(name)).toBe(60);
        name.replaceChildren('Κωνσταντίνος-Αλέξανδρος');
        await changed();
        expect(size(name)).toBeLessThan(50);
    });

    it('is measured again when its font arrives', () => {
        const name = start('<h1 class="name dz_fit">Κωνσταντίνος</h1>');
        column = 240;
        fonts.dispatchEvent(new Event('loadingdone'));
        expect(size(name)).toBeCloseTo(40, 1);
    });

    // Safari has no such event, and says "error" of a font that is late.
    it.each(['loading', 'error'] as const)('is measured again when a font arrives and nothing says so (%s)', async (status) => {
        let arrive = () => {};
        fonts.all = [
            { status, loaded: new Promise((done) => (arrive = () => done({} as FontFace))) },
            { status: 'error', loaded: Promise.reject(new Error('No such file')) },
        ];
        const name = start('<h1 class="name dz_fit">Κωνσταντίνος</h1>');
        column = 240;
        await nextFrame();
        expect(size(name)).toBeCloseTo(50, 1);
        arrive();
        await nextFrame();
        expect(size(name)).toBeCloseTo(40, 1);
    });

    it('is left alone by a font that arrives after it stopped', async () => {
        let arrive = () => {};
        fonts.all = [{ status: 'loading', loaded: new Promise((done) => (arrive = () => done({} as FontFace))) }];
        const name = start('<h1 class="name dz_fit">Κωνσταντίνος</h1>');
        stop();
        arrive();
        await nextFrame();
        expect(size(name)).toBe(60);
    });

    // A size on its way would pass for the design's own, and the text would get smaller each time.
    it('keeps its size when the design moves it from one size to another', async () => {
        const name = start('<h1 class="name dz_fit slow">Κωνσταντίνος</h1>');
        for (const width of [240, 300, 240, 300]) {
            await resize(width);
            expect(size(name)).toBeCloseTo(width / 6, 1);
        }
        name.firstChild!.nodeValue = 'Παπαδημητρακοπουλοπούλου';
        await changed();
        expect(size(name)).toBe(30);
        await resize(800);
        expect(name.outerHTML).toBe('<h1 class="name dz_fit slow">Παπαδημητρακοπουλοπούλου</h1>');
    });

    it('is found when it comes later', async () => {
        start('<p></p><h1 class="name dz_fit">Άρης</h1>');
        root.firstElementChild!.innerHTML = '<b class="name dz_fit">Κωνσταντίνος</b>';
        await changed();
        expect(size(root.querySelector('b')!)).toBeCloseTo(50, 1);
    });

    it('keeps the inside of its box free', () => {
        const name = start('<h1 class="name dz_fit" style="box-sizing: border-box; padding: 0 30px">Κωνσταντίνος</h1>');
        // 60 of the 300 are padding.
        expect(size(name)).toBeCloseTo(40, 1);
    });

    it('goes back to its own size when it stops', async () => {
        const name = start('<h1 class="name dz_fit">Κωνσταντίνος</h1>');
        stop();
        expect(name.outerHTML).toBe('<h1 class="name dz_fit">Κωνσταντίνος</h1>');
        await resize(240);
        expect(size(name)).toBe(60);
    });
});
