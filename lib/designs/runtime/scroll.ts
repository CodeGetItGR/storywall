// What a design marks data-scroll: a row that goes sideways with a finger, and that the arrow keys and the app's two
// buttons move (ScrollButtons).

const ROW = '.dz_scroll';
// A row where nothing stops goes by a little less than what shows, so the last thing seen is still there.
const PART = 0.8;
// A tap that comes sooner than this counts from where the one before it is going.
const ON_ITS_WAY_MS = 600;
// The keyboard's ring around something, in px.
const RING = 8;

// Whether there is more of the row to the left and to the right of what shows. Neither: nothing scrolls.
export type ScrollEnds = { before: boolean; after: boolean };

// The row that a button of the same section moves.
export const rowNear = (element: Element) => element.closest('[data-dz-section]')?.querySelector<HTMLElement>(ROW) ?? null;

const lengthOf = (row: HTMLElement) => row.scrollWidth - row.clientWidth;

// Where an element stands on the page, whatever moves it right now: a train still rolls in when the first tap comes.
function leftOf(element: HTMLElement): number {
    const around = element.offsetParent as HTMLElement | null;
    return element.offsetLeft + (around ? around.clientLeft + leftOf(around) : 0);
}

const lengthIn = (row: HTMLElement, value = '') => (Number.parseFloat(value) || 0) * (value.endsWith('%') ? row.clientWidth / 100 : 1);

// How far the row has scrolled when an element has stopped in it, as the browser counts it, and the element's own width.
// None: it doesn't stop.
function stopOf(element: Element, row: HTMLElement): { left: number; wide: number }[] {
    if (!(element instanceof HTMLElement)) return [];
    const { scrollSnapAlign = '', scrollMarginLeft, scrollMarginRight } = getComputedStyle(element);
    const part = { start: 0, center: 0.5, end: 1 }[scrollSnapAlign.split(' ').at(-1)!];
    if (part === undefined) return [];
    const { scrollPaddingLeft, scrollPaddingRight } = getComputedStyle(row);
    // The same point of the element and of the row meet, each with the margins the design gave it.
    const from = leftOf(element) - leftOf(row) - row.clientLeft - lengthIn(row, scrollMarginLeft);
    const width = element.offsetWidth + lengthIn(row, scrollMarginLeft) + lengthIn(row, scrollMarginRight);
    const edge = lengthIn(row, scrollPaddingLeft);
    const left = from + width * part - edge - (row.clientWidth - edge - lengthIn(row, scrollPaddingRight)) * part;
    return [{ left, wide: element.offsetWidth }];
}

const goingTo = new WeakMap<HTMLElement, { left: number; at: number }>();

function go(row: HTMLElement, left: number, still: boolean) {
    const to = Math.min(Math.max(left, 0), lengthOf(row));
    goingTo.set(row, { left: to, at: Date.now() });
    // Not "auto": a design may say that its row always glides.
    row.scrollTo({ left: to, behavior: still ? 'instant' : 'smooth' });
}

// Where the row is, or will be in a moment.
export function placeOf(row: HTMLElement): number {
    const last = goingTo.get(row);
    return last && Date.now() - last.at < ON_ITS_WAY_MS ? last.left : row.scrollLeft;
}

// Moves the row to the next thing that stops in it, or by most of its width.
export function scrollByOne(row: HTMLElement, by: 1 | -1, still: boolean): void {
    const from = placeOf(row);
    const stops = [...row.querySelectorAll('*')].flatMap((one) => stopOf(one, row));
    if (!stops.length) return go(row, from + by * row.clientWidth * PART, still);
    // The first stop can be a few pixels from the end of the row: a tap that only goes there seems to do nothing.
    const isAtEnd = by > 0 ? from <= 1 : from >= lengthOf(row) - 1;
    const least = isAtEnd ? Math.max(Math.min(...stops.map(({ wide }) => wide)) / 2, 1) : 1;
    const ahead = stops.map(({ left }) => left).filter((left) => (left - from) * by > least);
    // Past the last one there may still be something to see.
    if (by > 0) go(row, Math.min(...ahead, lengthOf(row)), still);
    else go(row, Math.max(...ahead, 0), still);
}

// A key pressed in the row. False: it isn't one of the row's, and the page has it.
export function scrollByKey(row: HTMLElement, key: string, still: boolean): boolean {
    if (lengthOf(row) <= 1) return false;
    if (key === 'ArrowRight' || key === 'ArrowLeft') scrollByOne(row, key === 'ArrowRight' ? 1 : -1, still);
    else if (key === 'Home' || key === 'End') go(row, key === 'Home' ? 0 : lengthOf(row), still);
    else return false;
    return true;
}

// Something in the row has the keyboard's focus. A browser is content when a corner of it shows, and lets the row stop there.
export function showInRow(element: HTMLElement, row: HTMLElement, still: boolean): void {
    const [here, around] = [element, row].map((one) => one.getBoundingClientRect());
    if (here.left - RING >= around.left && here.right + RING <= around.right) return;
    // With all of its item, or by itself in the middle.
    for (let one: Element | null = element; one && one !== row; one = one.parentElement) {
        const [stop] = stopOf(one, row);
        if (stop) return go(row, stop.left, still);
    }
    go(row, leftOf(element) - leftOf(row) - row.clientLeft + (element.offsetWidth - row.clientWidth) / 2, still);
}

// The items of the row that all show now and didn't when it was somewhere else.
export function newInView(row: HTMLElement, was: number): HTMLElement[] {
    const now = placeOf(row);
    return [...row.querySelectorAll<HTMLElement>('[data-dz-item]')].filter((item) => {
        const left = leftOf(item) - leftOf(row) - row.clientLeft;
        const shows = (from: number) => left >= from - 1 && left + item.offsetWidth <= from + row.clientWidth + 1;
        return shows(now) && !shows(was);
    });
}

// Tells which way a section's row has more, now and whenever that changes. Returns the way to stop.
export function watchEnds(section: HTMLElement, tell: (ends: ScrollEnds) => void): () => void {
    const row = () => section.querySelector<HTMLElement>(ROW);
    const tellNow = () => {
        const { scrollLeft = 0, scrollWidth = 0, clientWidth = 0 } = row() ?? {};
        tell({ before: scrollLeft > 1, after: scrollLeft < scrollWidth - clientWidth - 1 });
    };
    // The page's width changes, and what is in the row when a font or a picture comes late.
    const resized = new ResizeObserver(tellNow);
    const watchRow = () => {
        resized.disconnect();
        const now = row();
        if (now) [now, ...now.children].forEach((one) => resized.observe(one));
        tellNow();
    };
    watchRow();
    // An item that comes later, or the first one: a row that is the list itself isn't there without any.
    const changed = new MutationObserver(watchRow);
    changed.observe(section, { childList: true, subtree: true });
    // Wagons that roll in by themselves made it longer on their way.
    section.addEventListener('animationend', tellNow);
    // What is around an element only hears of its scrolling on the way down to it.
    section.addEventListener('scroll', tellNow, { capture: true, passive: true });
    return () => {
        resized.disconnect();
        changed.disconnect();
        section.removeEventListener('animationend', tellNow);
        section.removeEventListener('scroll', tellNow, { capture: true });
    };
}
