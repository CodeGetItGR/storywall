import type { CSSProperties } from 'react';

import type { DesignDeclarations, DesignPack } from '@/lib/designs/format';

// A pack's rules as CSS text. The schema already refused anything that could end a rule or load an address.

const block = (style: DesignDeclarations) => style.map(([property, value]) => `${property}:${value}`).join(';');

export function designCss({ rules, movements }: Pick<DesignPack, 'rules' | 'movements'>): string {
    const lines = rules.map(({ selector, style, width, hover, still }) => {
        // The still state sits on the element around the design's own, so it can stand before any selector.
        const target = still
            ? selector
                  .split(', ')
                  .map((one) => `:where(.dz_still) ${one}`)
                  .join(', ')
            : selector;
        const rule = `${target}{${block(style)}}`;
        if (width) return `@container dz ${width}{${rule}}`;
        return hover ? `@media (hover:hover){${rule}}` : rule;
    });
    const steps = movements.map(({ name, steps: all }) => `@keyframes ${name}{${all.map(({ at, style }) => `${at}{${block(style)}}`).join('')}}`);
    return [...lines, ...steps].join('\n');
}

// Without the signs that change where a quoted address ends: the rest of it would count as styles.
const cssUrl = (url: string) => `url("${url.replace(/["\\\n\r\f]/g, encodeURIComponent)}")`;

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

export function inlineStyle(style: DesignDeclarations | undefined): CSSProperties {
    const written = new Map<string, string>();
    for (const [property, value] of style ?? []) {
        // Set again, a name keeps its first place, and "margin: 1px; margin-top: 2px; margin: 3px" would lose its end.
        written.delete(camel(property));
        written.set(camel(property), value);
    }
    return Object.fromEntries(written) as CSSProperties;
}

// One style on top of another. A name both have moves to the end, or a shorthand written after it would win over it.
export function styleOver(under: CSSProperties, over: CSSProperties): CSSProperties {
    const rest = Object.entries(under).filter(([name]) => !(name in over));
    return { ...Object.fromEntries(rest), ...over };
}
