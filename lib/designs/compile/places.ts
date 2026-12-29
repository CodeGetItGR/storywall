import type { ProblemList } from '@/lib/designs/compile/problems';
import type { Place, SectionRule } from '@/lib/designs/contract';
import type { DesignWords } from '@/lib/designs/format';

// Where the places of a section may stand, and what the section must have (SECTION_RULES in contract.ts).

export function knownPlaces({ must, may, list, flags = [], isApps }: SectionRule, ownTexts: readonly string[], scrolls: boolean) {
    const keysOf = (places: readonly Place[] = []) => places.map(({ kind, name }) => `${kind} ${name}`);
    const inItems = new Set([...keysOf(list?.must), ...keysOf(list?.may)]);
    const outside = new Set([
        ...[...keysOf(must), ...keysOf(may)],
        ...ownTexts.map((name) => `text ${name}`),
        ...(isApps ? [] : ['app extras', ...(scrolls ? ['app scroll-buttons'] : [])]),
    ]);
    const has = (kind: Place['kind'], name: string, inItem: boolean) => (inItem ? inItems : outside).has(`${kind} ${name}`);
    // What data-if and data-unless can ask about. The app's own parts aren't among it.
    const canAsk = (name: string, inItem: boolean) =>
        has('text', name, inItem) ||
        has('photo', name, inItem) ||
        (!inItem && name === list?.name) ||
        ownTexts.includes(name) ||
        flags.includes(name);
    return { has, canAsk };
}

const markOf = ({ kind, name }: Place) => `[data-${kind}="${name}"]`;
const itemOf = (element: Element) => element.closest('[data-item]');
// The section's own element too: what can't stand on it is reported there (page.ts), and not as missing.
const allIn = (section: Element, mark: string) => [section, ...section.querySelectorAll(mark)].filter((one) => one.matches(mark));

function checkList(section: Element, { name, must, looks: kinds = [] }: NonNullable<SectionRule['list']>, add: ProblemList['add']) {
    const lists = allIn(section, `[data-each="${name}"]`).map((list) => [...list.children].filter((child) => child.hasAttribute('data-item')));
    // A list with places it must have is short of them when it has no look at all.
    if (!lists.length || (!must.length && !lists.some((looks) => looks.length))) add('list', name);
    for (const place of must) {
        // The looks take turns, so whoever gets one without the place would lose it.
        const mark = markOf(place);
        const inEveryLook = (looks: Element[]) => looks.length > 0 && looks.every((look) => look.matches(mark) || look.querySelector(mark));
        if (!lists.some(inEveryLook)) add('placeMissing', place.name);
    }
    for (const looks of lists) {
        const named = looks.map((look) => look.getAttribute('data-item') ?? '').filter(Boolean);
        for (const [index, kind] of named.entries()) if (!kinds.includes(kind) || named.indexOf(kind) < index) add('mark', `data-item="${kind}"`);
        // Whatever is of no such kind has nothing to look like.
        if (named.length && named.length === looks.length) add('list', name);
    }
}

// A box opens what stands in its own item, or else in the section outside the list.
function checkBoxes(section: Element, add: ProblemList['add']) {
    const insides = new Set([...section.querySelectorAll('[data-box-inside]')].map(itemOf));
    const boxes = [...section.querySelectorAll('[data-box]')].map((box) => {
        const item = insides.has(itemOf(box)) ? itemOf(box) : null;
        const around = box.closest('[data-box-inside]');
        return { item, isInIt: around !== null && itemOf(around) === item };
    });
    const opened = new Set(boxes.map(({ item }) => item));
    // Closed, an inside takes no space, and a box in it is gone too. That one can close it, and another has to open it.
    const opening = new Set(boxes.filter(({ isInIt }) => !isInIt).map(({ item }) => item));
    if ([...opened].some((item) => !insides.has(item))) add('mark', 'data-box');
    if ([...insides].some((item) => !opened.has(item))) add('mark', 'data-box-inside');
    if ([...insides].some((item) => opened.has(item) && !opening.has(item))) add('mark', 'data-box (data-box-inside)');
}

// What a guest taps in the game. What each of its looks may be is said where it is read (page.ts).
function checkGame(section: Element, add: ProblemList['add']) {
    const [area, ...others] = section.querySelectorAll('[data-game]');
    if (!area) add('placeMissing', 'data-game');
    if (others.length) add('mark', 'data-game');
    if (area && ![...area.children].some((child) => child.hasAttribute('data-item'))) add('placeMissing', 'data-item');
    // Gone at the end, it could neither say the result nor give the keyboard's focus back to the button (GameArea).
    for (const mark of ['data-if', 'data-unless']) if (area?.closest(`[${mark}]`)) add('mark', `${mark} (data-game)`);
}

// Texts the app says by itself, so nothing in the page shows that one is missing. {n} becomes a number in two of them.
const WITH_NUMBER = ['result', 'record'];
function checkWords(needed: readonly string[], texts: Record<string, DesignWords>, add: ProblemList['add']) {
    for (const name of needed) {
        const words = texts[name];
        if (!words) add('gameWords', name);
        else if (WITH_NUMBER.includes(name) && !(words.el.includes('{n}') && words.en.includes('{n}'))) add('gameWords', `${name} {n}`);
    }
}

export function checkSection(section: Element, rule: SectionRule, texts: Record<string, DesignWords>, add: ProblemList['add']) {
    const { must, list, words } = rule;
    for (const place of must) if (!allIn(section, markOf(place)).some((one) => !itemOf(one))) add('placeMissing', place.name);
    if (list) checkList(section, list, add);
    checkBoxes(section, add);
    // Only the game has words of its own that it can't do without.
    if (words) {
        checkGame(section, add);
        checkWords(words, texts, add);
    }
}
