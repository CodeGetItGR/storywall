// What a design may hold: its sections, the places the app fills, the marks and the elements. The compiler checks a
// file against this list and the page draws from it, so both always agree (docs/designs/guide.md).

export const DESIGN_SECTIONS = ['parents', 'godparents'] as const;
export type DesignSectionName = (typeof DESIGN_SECTIONS)[number];

type SectionRule = {
    // The section's list, and the texts inside each of its items.
    list: string;
    must: readonly string[];
    may: readonly string[];
};

export const SECTION_RULES: Record<DesignSectionName, SectionRule> = {
    parents: { list: 'people', must: ['name'], may: ['label'] },
    godparents: { list: 'people', must: ['name'], may: [] },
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
export type DesignTag = (typeof HTML_TAGS)[number];

// Marks the designer writes. A style can pick an element by one of these, or by one the app sets.
export const DESIGN_MARKS = ['section', 'text', 'each', 'item', 'on-tap', 'on-seen', 'appear', 'burst', 'label', 'decor'] as const;
export type DesignMark = (typeof DESIGN_MARKS)[number];
export const APP_MARKS = ['data-play', 'data-seen'] as const;

export const isDesignMark = (name: string): name is DesignMark => (DESIGN_MARKS as readonly string[]).includes(name);
export const isDesignSection = (name: string): name is DesignSectionName => (DESIGN_SECTIONS as readonly string[]).includes(name);
export const isDesignTag = (name: string): name is DesignTag => (HTML_TAGS as readonly string[]).includes(name);

// The class a mark gives its element. A designer's own classes start with dz-, the app's with dz_, so the two never
// meet. A text loses every attribute but its class while the host types in it, so a
// design's styles look for the class, never the attribute.
export const markClass = (mark: string, value = '') => (value ? `dz_${mark}-${value}` : `dz_${mark}`);
