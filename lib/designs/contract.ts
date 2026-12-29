// What a design may hold: its sections, the places the app fills, the marks and the elements. The compiler checks a
// file against this list and the page draws from it, so both always agree (docs/designs/guide.md).

export const DESIGN_SECTIONS = [
    'cover',
    'invitation',
    'date',
    'countdown',
    'baby',
    'parents',
    'godparents',
    'names',
    'couple',
    'sponsors',
    'story',
    'schedule',
    'places',
    'game',
    'photos',
    'photo',
    'dress-code',
    'wishes',
    'gift',
    'stay',
    'faq',
    'contact',
    'rsvp',
    'plain',
] as const;
export type DesignSectionName = (typeof DESIGN_SECTIONS)[number];

// What the app draws itself: anything that saves, sends or opens something.
export const APP_PARTS = [
    'rsvp',
    'rsvp-link',
    'session-reply',
    'calendar',
    'map',
    'links',
    'gift-details',
    'wish-form',
    'wish-links',
    'game-start',
    'scroll-buttons',
    'extras',
    'content',
] as const;
export type AppPart = (typeof APP_PARTS)[number];

export type Place = { kind: 'text' | 'app'; name: string } | { kind: 'photo'; name: 'photo' };
export type SectionRule = {
    // Outside the list. Besides these, every section but "plain" may have a heading, texts of its own and the app's extras.
    must: readonly Place[];
    may: readonly Place[];
    // The section's list, and the places inside each of its items.
    list?: {
        name: 'people' | 'items' | 'colors';
        must: readonly Place[];
        may: readonly Place[];
        // The kinds a look can be for, as in data-item="ceremony".
        looks?: readonly string[];
    };
    // What data-if and data-unless may ask besides the section's places.
    flags?: readonly string[];
    // Texts of the design's own that the section can't do without.
    words?: readonly string[];
    // The app draws all that is in it, whatever the host's section is: no heading, no words of the design's own, no extras.
    isApps?: boolean;
};

const texts = (...names: string[]): Place[] => names.map((name) => ({ kind: 'text', name }));
const apps = (...names: AppPart[]): Place[] => names.map((name) => ({ kind: 'app', name }));
const PHOTO: Place = { kind: 'photo', name: 'photo' };

export const SECTION_RULES: Record<DesignSectionName, SectionRule> = {
    cover: { must: texts('title', 'date'), may: [...texts('time', 'place'), PHOTO, ...apps('rsvp-link')] },
    invitation: { must: texts('text'), may: [] },
    date: { must: [...texts('date'), ...apps('calendar')], may: texts('weekday', 'day', 'month', 'year', 'time') },
    countdown: {
        must: texts('days'),
        may: texts('hours', 'minutes', 'seconds', 'daysLabel', 'hoursLabel', 'minutesLabel', 'secondsLabel'),
    },
    baby: { must: texts('name'), may: [...texts('message'), PHOTO] },
    parents: { must: [], may: [], list: { name: 'people', must: texts('name'), may: [...texts('label'), PHOTO] } },
    godparents: { must: [], may: [], list: { name: 'people', must: texts('name'), may: [PHOTO] } },
    names: { must: texts('first', 'second'), may: [] },
    couple: {
        must: [],
        may: [],
        list: { name: 'people', must: texts('name'), may: [...texts('role', 'familyLabel', 'family'), PHOTO] },
    },
    sponsors: { must: [], may: [], list: { name: 'people', must: texts('name'), may: [PHOTO] } },
    story: { must: [], may: [], list: { name: 'items', must: texts('title', 'text'), may: texts('subtitle') } },
    schedule: {
        must: apps('calendar'),
        may: [],
        list: { name: 'items', must: [...texts('title'), ...apps('session-reply')], may: texts('time', 'place', 'day') },
    },
    places: {
        must: [],
        may: [],
        list: {
            name: 'items',
            must: [...texts('name', 'sessions'), ...apps('map')],
            may: texts('address'),
            looks: ['ceremony', 'welcome', 'reception'],
        },
    },
    game: {
        must: [...apps('game-start'), ...texts('result')],
        may: texts('score', 'seconds'),
        flags: ['playing'],
        words: ['start', 'again', 'result', 'resultOne', 'record'],
    },
    photos: { must: [], may: [], list: { name: 'items', must: [PHOTO], may: [] } },
    photo: { must: [PHOTO], may: [] },
    // A colour is on its item (--item-color), so its look needs nothing in it.
    'dress-code': { must: texts('note'), may: [], list: { name: 'colors', must: [], may: [] } },
    wishes: { must: apps('wish-form', 'wish-links'), may: [], list: { name: 'items', must: texts('text'), may: texts('author') } },
    gift: { must: apps('gift-details'), may: [] },
    stay: { must: [], may: texts('subtitle'), list: { name: 'items', must: [...texts('name'), ...apps('links')], may: texts('address') } },
    faq: { must: [], may: [], list: { name: 'items', must: texts('question', 'answer'), may: [] } },
    contact: { must: [], may: [], list: { name: 'people', must: apps('links'), may: texts('name') } },
    rsvp: { must: apps('rsvp'), may: [] },
    plain: { must: apps('content'), may: [], isApps: true },
};

export const HTML_TAGS = [
    'section',
    'div',
    'span',
    'p',
    'h1',
    'h2',
    'h3',
    'h4',
    'b',
    'strong',
    'i',
    'em',
    'small',
    'br',
    'ul',
    'ol',
    'li',
    'figure',
    'figcaption',
    'button',
    'img',
] as const;
// A drawing inside the page: an <svg> and its shapes.
export const DRAWING_TAGS = ['svg', 'g', 'path', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'rect'] as const;
export type DrawingTag = (typeof DRAWING_TAGS)[number];
export type DesignTag = (typeof HTML_TAGS)[number] | DrawingTag;
// By React's names. In the page it is stroke-width (compile/svg.ts).
export const DRAWING_ATTRIBUTES = [
    'viewBox',
    'preserveAspectRatio',
    'd',
    'points',
    'x',
    'y',
    'x1',
    'y1',
    'x2',
    'y2',
    'cx',
    'cy',
    'r',
    'rx',
    'ry',
    'width',
    'height',
    'transform',
    'opacity',
    'fill',
    'fillOpacity',
    'fillRule',
    'stroke',
    'strokeWidth',
    'strokeOpacity',
    'strokeLinecap',
    'strokeLinejoin',
    'strokeMiterlimit',
    'strokeDasharray',
    'strokeDashoffset',
] as const;
export type DrawingAttribute = (typeof DRAWING_ATTRIBUTES)[number];

// Marks the designer writes. A style can pick an element by one of these, or by one the app sets.
export const DESIGN_MARKS = [
    'section',
    'text',
    'photo',
    'app',
    'each',
    'item',
    'if',
    'unless',
    'on-tap',
    'on-seen',
    'appear',
    'burst',
    'scroll',
    'letters',
    'fit',
    'box',
    'box-inside',
    'label',
    'decor',
    'game',
    'seconds',
] as const;
export type DesignMark = (typeof DESIGN_MARKS)[number];
// Without a cover there is no name on the page, and without the other nobody can answer. A design is to have 'plain' too, but
// one without it works: what it doesn't draw then stands on the page itself. The circus has none yet (KAN-371).
export const REQUIRED_SECTIONS: readonly DesignSectionName[] = ['cover', 'rsvp'];
// The last two are only on the app's own parts.
export const APP_MARKS = ['data-play', 'data-seen', 'data-open', 'data-now', 'data-new', 'data-letter', 'data-part', 'data-selected'] as const;

// What a style may dress in the app's own parts, by data-part, and the states it may name after it.
export const PART_NAMES = ['form', 'label', 'field', 'choice', 'button', 'link', 'icon', 'photo', 'message'] as const;
export const PART_STATES = ['[data-selected]', ':hover', ':active', ':focus-visible', ':disabled'] as const;

export const isDesignMark = (name: string): name is DesignMark => (DESIGN_MARKS as readonly string[]).includes(name);
export const isDesignSection = (name: string): name is DesignSectionName => (DESIGN_SECTIONS as readonly string[]).includes(name);
export const isDrawingTag = (name: string): name is DrawingTag => (DRAWING_TAGS as readonly string[]).includes(name);
export const isDesignTag = (name: string): name is DesignTag => isDrawingTag(name) || (HTML_TAGS as readonly string[]).includes(name);

// The class a mark gives its element. A designer's own classes start with dz-, the app's with dz_, so the two never
// meet. A text loses every attribute but its class while the host types in it, so a
// design's styles look for the class, never the attribute.
export const markClass = (mark: string, value = '') => (value ? `dz_${mark}-${value}` : `dz_${mark}`);
// With "inside" in it, data-box would get the class of data-box-inside, which the app hides until the box opens.
export const isOtherMark = (mark: string, value: string) => isDesignMark(`${mark}-${value}`);
