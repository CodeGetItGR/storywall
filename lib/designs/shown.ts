import { type DesignSectionName, SECTION_RULES } from '@/lib/designs/contract';
import type { DesignNode, DesignPack } from '@/lib/designs/format';
import type { DesignItem, DesignPhoto, DesignText, DesignValues } from '@/lib/designs/values/types';

// What of a design is on the page right now: which elements are there, what stands in them and how they are read aloud.

export type ShownScene = {
    name: DesignSectionName;
    pack: Pick<DesignPack, 'labels'>;
    values: DesignValues;
    lang: 'el' | 'en';
    // The host is typing in the section, so an empty text is a place to type in.
    isTyping: boolean;
    // What a host who isn't editing reads, in grey, where a text is empty. Guests have none.
    hintOf?: (text: DesignText) => string | undefined;
    // What the design draws where there is no photo, when it has the host's camera over it (photoPlace.ts).
    photoArt?: readonly DesignNode[];
};

// The marks a movement or a style reads while the page runs. The rest are only for the compiler and the classes.
const LIVE_MARKS = ['on-tap', 'on-seen', 'appear', 'burst'] as const;

// Every object has a "constructor" of its own.
export const ownOf = <T>(all: Readonly<Record<string, T>>, name: string): T | undefined => (Object.hasOwn(all, name) ? all[name] : undefined);

// In an item, the item's own. One it lacks is nobody else's.
export const textOf = (name: string, { values }: ShownScene, item?: DesignItem): DesignText | undefined => ownOf((item ?? values).texts, name);
// A photo, or its empty place for a host who can fill it. Where the design draws something instead, that is there.
export function photoOf({ values, photoArt }: ShownScene, item?: DesignItem): DesignPhoto | undefined {
    const { photo } = item ?? values;
    return photo?.url === undefined && photoArt?.length ? undefined : photo;
}

// What data-if and data-unless ask: whether there is something to show.
function hasSomething(asked: string, scene: ShownScene, item?: DesignItem): boolean {
    const { list } = SECTION_RULES[scene.name];
    // An item is asked about its own places. The design's own words belong to the section.
    const whose = [...(list?.must ?? []), ...(list?.may ?? [])].some(({ name }) => name === asked) ? item : undefined;
    const text = textOf(asked, scene, whose);
    if (text) return text.shown.trim() !== '' || (scene.isTyping && text.path !== undefined) || Boolean(scene.hintOf?.(text));
    if (asked === 'photo') return photoOf(scene, whose) !== undefined;
    return (asked === list?.name && scene.values.items.length > 0) || (scene.values.flags ?? []).includes(asked);
}

export function isThere({ marks = {} }: DesignNode, scene: ShownScene, item?: DesignItem): boolean {
    if (marks.if !== undefined && !hasSomething(marks.if, scene, item)) return false;
    return marks.unless === undefined || !hasSomething(marks.unless, scene, item);
}

// What the event says in an element and everything in it that is read aloud.
function wordsIn(node: DesignNode, scene: ShownScene, item?: DesignItem): string[] {
    const { marks = {}, children = [] } = node;
    if (marks.decor !== undefined || !isThere(node, scene, item)) return [];
    const text = marks.text === undefined ? undefined : textOf(marks.text, scene, item)?.shown.trim();
    const photo = marks.photo === undefined ? undefined : photoOf(scene, item);
    return [text, photo?.url && photo.alt, ...children.flatMap((child) => wordsIn(child, scene, item))].filter((one): one is string => Boolean(one));
}

// A list keeps its role, or its items would be no items any more.
const LISTS: readonly string[] = ['ul', 'ol'];

export function attributesOf(node: DesignNode, scene: ShownScene, item?: DesignItem): Record<string, string | undefined> {
    const { tag, id, marks = {} } = node;
    const attributes: Record<string, string | undefined> = { id };
    for (const mark of LIVE_MARKS) if (marks[mark] !== undefined) attributes[`data-${mark}`] = marks[mark];
    const label = marks.label && ownOf(scene.pack.labels, marks.label)?.[scene.lang];
    if (label) attributes['aria-label'] = label;
    if (marks.decor !== undefined) attributes['aria-hidden'] = 'true';
    // A row that goes sideways is reached by the keyboard too, and read by the section's heading. So is the play area of a
    // game, which only takes the focus of a balloon that goes (useGameArea).
    if (marks.scroll !== undefined || marks.game !== undefined) {
        const heading = textOf('heading', scene)?.shown.trim();
        Object.assign(attributes, {
            tabIndex: marks.game === undefined ? '0' : '-1',
            role: LISTS.includes(tag) ? undefined : 'group',
            'aria-label': label || heading || undefined,
        });
    }
    if (tag === 'svg') {
        // A drawing is one picture with one name, or nothing at all: its shapes would be read one by one.
        if (label && marks.decor === undefined) attributes.role = 'img';
        else Object.assign(attributes, { 'aria-hidden': 'true', focusable: 'false' });
    }
    if (tag === 'button') {
        attributes.type = 'button';
        // A button's label is all that is read of it, so a name in it is said there too.
        if (label) attributes['aria-label'] = [label, ...wordsIn(node, scene, item)].join(', ');
    }
    return attributes;
}
