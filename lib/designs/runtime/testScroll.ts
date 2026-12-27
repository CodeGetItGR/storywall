import { vi } from 'vitest';

// For tests: jsdom lays nothing out, so a row of items gets its sizes and its scrolling here.

export function stubScrolling() {
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            disconnect() {}
        },
    );
}

type Row = {
    items: number;
    itemWidth: number;
    padding: number;
    width: number;
    // Each item's scroll-snap-align.
    stops: string;
    // scroll-padding and scroll-margin, by their names in a style object.
    margins?: Record<string, string>;
    // It takes its time to get there, so it hasn't moved yet when the test looks.
    glides?: boolean;
};

const define = (element: HTMLElement, all: Record<string, () => unknown>) =>
    Object.entries(all).forEach(([name, get]) => Object.defineProperty(element, name, { configurable: true, get }));

// A scroller with one item and a list of the others, as a train has them.
export function layRow(section: HTMLElement, { items, itemWidth, padding, width, stops, margins = {}, glides = false }: Row) {
    section.innerHTML = '<div class="dz_scroll"><i></i><div class="list"></div></div>';
    const scroller = section.querySelector<HTMLElement>('.dz_scroll')!;
    const list = section.querySelector<HTMLElement>('.list')!;
    const all = () => [scroller.querySelector('i')!, ...list.children] as HTMLElement[];
    const place = (item: HTMLElement) => {
        item.style.setProperty('scroll-snap-align', stops);
        // Its place on the page, whoever it is measured from.
        define(item, {
            offsetWidth: () => itemWidth,
            offsetLeft: () => padding + itemWidth * all().indexOf(item),
            offsetParent: () => scroller,
        });
    };
    const add = () => place(list.appendChild(document.createElement('i')));
    place(all()[0]);
    for (let index = 1; index < items; index += 1) add();
    const wide = () => Math.max(width, padding * 2 + itemWidth * all().length);
    define(scroller, { clientWidth: () => width, scrollWidth: wide, offsetWidth: () => width, offsetLeft: () => 0, offsetParent: () => null });
    scroller.scrollTo = vi.fn((to?: ScrollToOptions | number) => {
        if (!glides && typeof to === 'object') scroller.scrollLeft = to.left ?? 0;
    });
    // jsdom drops a style it doesn't know.
    const real = getComputedStyle;
    vi.stubGlobal('getComputedStyle', (element: Element) => {
        const isItem = all().includes(element as HTMLElement);
        const known: Record<string, string> = { ...margins, scrollSnapAlign: isItem ? stops : 'none' };
        return new Proxy(real(element), { get: (style, name) => known[String(name)] ?? (Reflect.get(style, name) as unknown) });
    });
    return { scroller, add, max: wide() - width };
}
