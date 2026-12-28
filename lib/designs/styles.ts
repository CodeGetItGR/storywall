import type { CSSProperties } from 'react';

import { mixColors } from '@/lib/contrast';
import { type DesignDeclarations, type DesignPack, isPartSelector } from '@/lib/designs/format';
import { readableShade } from '@/lib/pageTone';

// A pack's rules as CSS text. The schema already refused anything that could end a rule or load an address.

// Two designs can be on one page, an invitation and the preview of another over it, and both may have a .card and a
// movement called pop. So a rule only counts inside its own design's frame, and a movement's name ends in the pack's id.
export const frameClass = (id: string) => `dz_frame-${id}`;

const MAY_NAME_MOVEMENT = /^(--|(-webkit-)?animation)/;
// The compiler gave every movement's name its "dz-", and nothing else in a value starts so.
const valueOf = ([property, value]: DesignDeclarations[number], id: string) =>
    MAY_NAME_MOVEMENT.test(property) ? value.replace(/(^|[\s,(])(dz-[\w-]+)/g, `$1$2_${id}`) : value;

// Styles some browsers still know only as -webkit-…: a mask, and letters filled with a gradient, in Chrome up to 119,
// the rest on iPhones. The app's own get that name when they are built, and a design's never go through that.
const HAS_OLDER_NAME =
    /^(background-clip|mask(-(image|size|position|repeat|origin|clip))?|user-select|backdrop-filter|box-decoration-break|hyphens|text-decoration)$/;
function withOlderNames(style: DesignDeclarations): DesignDeclarations {
    const names = new Set(style.map(([property]) => property));
    return style.flatMap((one): DesignDeclarations => {
        const older = `-webkit-${one[0]}`;
        return HAS_OLDER_NAME.test(one[0]) && !names.has(older) ? [[older, one[1]], one] : [one];
    });
}

// One of the app's buttons that is off may only say so, to keep the keyboard's focus (ScrollButtons).
const partSelector = (selector: string) => selector.replace(':disabled', ':is(:disabled,[aria-disabled=true])');

// The app's ring around one of its fields shows with every tap, and goes where the design draws its own (design.css). One
// that only gives the field a shadow, or takes it away, would leave nobody to see where the focus is.
const drawsRing = (selectors: readonly string[], style: DesignDeclarations) =>
    selectors.every((one) => isPartSelector(one) && one.includes(':focus-visible')) &&
    style.some(([property, value]) => property === 'box-shadow' && value !== 'none');

export function designCss({ id, rules, movements }: Pick<DesignPack, 'id' | 'rules' | 'movements'>): string {
    const block = (style: DesignDeclarations) =>
        withOlderNames(style)
            .map((one) => `${one[0]}:${valueOf(one, id)}`)
            .join(';');
    const own = `.${frameClass(id)}`;
    const lines = rules.map(({ selector, style, width, hover, still }) => {
        // The frame, which also holds the still state, stands before any selector. :where() adds no strength. One of the
        // app's parts has a look of its own already, by selectors such as ".smd-invitation .rsvp-form input", so there
        // the frame counts three times.
        const frame = `:where(${own}${still ? '.dz_still' : ''})`;
        const strongFrame = `${own.repeat(3)}${still ? ':where(.dz_still)' : ''}`;
        const selectors = selector.split(', ');
        const target = selectors.map((one) => (isPartSelector(one) ? `${strongFrame} ${partSelector(one)}` : `${frame} ${one}`)).join(', ');
        const rule = `${target}{${block(style)}${drawsRing(selectors, style) ? ';--dz-ring:transparent' : ''}}`;
        if (width) return `@container dz ${width}{${rule}}`;
        return hover ? `@media (hover:hover){${rule}}` : rule;
    });
    const steps = movements.map(
        ({ name, steps: all }) => `@keyframes ${name}_${id}{${all.map(({ at, style }) => `${at}{${block(style)}}`).join('')}}`,
    );
    return [...lines, ...steps].join('\n');
}

// Without the signs that change where a quoted address ends: the rest of it would count as styles.
export const cssUrl = (url: string) => `url("${url.replace(/["\\\n\r\f]/g, encodeURIComponent)}")`;

// A design's fonts and colours, as its own styles and the app's parts read them.
export const lookVars = ({ colors }: Pick<DesignPack, 'colors'>, titleFont: string, bodyFont: string) =>
    ({
        '--title-font': titleFont,
        '--body-font': bodyFont,
        '--dz-text': colors.text,
        '--dz-primary': colors.primary,
        '--dz-secondary': colors.secondary,
        '--dz-button-bg': colors.buttonBg,
        '--dz-button-text': colors.buttonText,
        '--dz-page': colors.page,
        // What is written on the curtain: the main colour, darker, or the closest shade of it that reads on the second one.
        '--dz-plate-ink': readableShade(colors.secondary, mixColors(colors.primary, '#000000', 0.27)),
    }) as CSSProperties;

// Each picture's address as the variable the styles read. A section gets them when it is near the screen, so its
// pictures don't load before that; the outer element only gets the ones it draws itself.
export function pictureVars(pack: DesignPack, urls: Readonly<Record<string, string>>, only?: 'root'): CSSProperties {
    const vars: Record<string, string> = {};
    for (const [id, picture] of Object.entries(pack.pictures))
        if (urls[id] && (!only || picture.root)) vars[`--p${picture.number}`] = cssUrl(urls[id]);
    return vars as CSSProperties;
}

const camel = (property: string) =>
    property.startsWith('--') ? property : property.replace(/^-ms-/, 'ms-').replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

export function inlineStyle(style: DesignDeclarations | undefined, id: string): CSSProperties {
    const written = new Map<string, string>();
    for (const one of withOlderNames(style ?? [])) {
        const name = camel(one[0]);
        // Set again, a name keeps its first place, and "margin: 1px; margin-top: 2px; margin: 3px" would lose its end.
        written.delete(name);
        written.set(name, valueOf(one, id));
    }
    return Object.fromEntries(written) as CSSProperties;
}

// What a host can choose that is also a part of a "font" or a "margin" (textStyle.ts).
const PARTS = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'marginTop', 'marginBottom'];

// One style on top of another. A name both have moves to the end, or a shorthand written after it would win over it.
export function styleOver(under: CSSProperties, over: CSSProperties): CSSProperties {
    const rest = Object.entries(under).filter(([name]) => !(name in over));
    const style = { ...Object.fromEntries(rest), ...over };
    if (!('font' in style) && !('margin' in style)) return style;
    // One with a variable in it is still whole here (compile/shorthands.ts), and React writes only what changed: a part
    // the host takes back would stay empty. So every value ends in spaces that say which parts are chosen. React then
    // writes all of them again when those change, and leaves the spaces out.
    const chosen = PARTS.map((part) => (part in over ? ' ' : '\t')).join('');
    return Object.fromEntries(Object.entries(style).map(([name, value]) => [name, `${value}${chosen}`]));
}
