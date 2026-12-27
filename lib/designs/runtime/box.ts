import { ends } from '@/lib/designs/runtime/play';
import { throwStars } from '@/lib/designs/runtime/stars';

// What a design marks data-box: a button that opens and closes what it marks data-box-inside. Both have data-open while
// it is open. React knows nothing of it, so drawing the section anew leaves it as it is.

const BOX = '.dz_box';
const INSIDE = '.dz_box-inside';
let named = 0;

const allIn = (around: Element | null, selector: string) => [...(around?.querySelectorAll<HTMLElement>(selector) ?? [])];
const itemOf = (element: Element) => element.closest('.dz_item');

// What stands in the box's own item, or else in its section outside the list, as the compiler reads it (compile/places.ts).
function insidesOf(box: HTMLElement): HTMLElement[] {
    const all = allIn(box.closest('[data-dz-section]'), INSIDE);
    const own = all.filter((inside) => itemOf(inside) === itemOf(box));
    return own.length ? own : all.filter((inside) => !itemOf(inside));
}

// Another box may open the same, or stand in it to close it.
const boxesOf = (box: HTMLElement, insides: HTMLElement[]) =>
    allIn(box.closest('[data-dz-section]'), BOX).filter((other) => insidesOf(other)[0] === insides[0]);

function setOpen(box: HTMLElement, insides: HTMLElement[], isOpen: boolean) {
    const boxes = boxesOf(box, insides);
    for (const one of boxes) one.setAttribute('aria-expanded', String(isOpen));
    for (const one of [...boxes, ...insides]) one.toggleAttribute('data-open', isOpen);
}

// Tells a screen reader what each box opens and whether it is open, and opens all of them while the host edits. Asked
// again when something new is drawn, it leaves open what is. Returns the way to stop.
export function readyBoxes(root: HTMLElement, isEditing: boolean): () => void {
    const each = (isOpen: (all: HTMLElement[]) => boolean) => {
        for (const box of allIn(root, BOX)) {
            const insides = insidesOf(box);
            if (!insides.length) continue;
            for (const inside of insides) inside.id ||= `dz_inside-${(named += 1)}`;
            // An id of the design's own comes again with every item, and finds only the first.
            const found = insides.filter((inside) => document.getElementById(inside.id) === inside);
            if (found.length) box.setAttribute('aria-controls', found.map(({ id }) => id).join(' '));
            else box.removeAttribute('aria-controls');
            setOpen(box, insides, isOpen([box, ...insides]));
        }
    };
    each((all) => isEditing || all.some((one) => one.hasAttribute('data-open')));
    // Nothing moves by itself then, so what a design brings in with a movement is there at once.
    if (isEditing)
        for (const one of allIn(root, `${BOX}, ${INSIDE}`))
            for (const movement of one.getAnimations?.({ subtree: true }) ?? []) if (ends(movement)) movement.finish();
    return () => {
        if (isEditing) each(() => false);
    };
}

// A tap on a box.
export function toggleBox(button: HTMLElement, still: boolean): void {
    const insides = insidesOf(button);
    if (!insides.length) return;
    const opens = !button.hasAttribute('data-open');
    const isIn = (element: Element | null) => insides.some((inside) => inside.contains(element));
    const losesFocus = !opens && isIn(document.activeElement);
    setOpen(button, insides, opens);
    // What had the keyboard's focus is gone with the inside. A box that opens it again has it now.
    if (losesFocus)
        boxesOf(button, insides)
            .find((box) => !isIn(box))
            ?.focus();
    if (opens && !still && button.dataset.burst === 'stars') throwStars(button);
}
