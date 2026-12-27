import type { ProblemList } from '@/lib/designs/compile/problems';
import type { Place, SectionRule } from '@/lib/designs/contract';

// Where the places of a section may stand, and what the section must have (SECTION_RULES in contract.ts).

export function knownPlaces({ must, may, list, flags = [] }: SectionRule, ownTexts: readonly string[], scrolls: boolean) {
    const keysOf = (places: readonly Place[] = []) => places.map(({ kind, name }) => `${kind} ${name}`);
    const inItems = new Set([...keysOf(list?.must), ...keysOf(list?.may)]);
    const outside = new Set([
        ...[...keysOf(must), ...keysOf(may)],
        ...ownTexts.map((name) => `text ${name}`),
        ...['app extras', ...(scrolls ? ['app scroll-buttons'] : [])],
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

function checkList(section: Element, { name, must, looks: kinds = [] }: NonNullable<SectionRule['list']>, add: ProblemList['add']) {
    const lists = [...section.querySelectorAll(`[data-each="${name}"]`)].map((list) =>
        [...list.children].filter((child) => child.hasAttribute('data-item')),
    );
    if (!lists.length) add('list', name);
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
    const opened = new Set([...section.querySelectorAll('[data-box]')].map(itemOf).map((item) => (insides.has(item) ? item : null)));
    if ([...opened].some((item) => !insides.has(item))) add('mark', 'data-box');
    if ([...insides].some((item) => !opened.has(item))) add('mark', 'data-box-inside');
}

export function checkSection(section: Element, { must, list }: SectionRule, add: ProblemList['add']) {
    for (const place of must) if (![...section.querySelectorAll(markOf(place))].some((one) => !itemOf(one))) add('placeMissing', place.name);
    if (list) checkList(section, list, add);
    checkBoxes(section, add);
}
