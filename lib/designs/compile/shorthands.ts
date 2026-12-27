import { type CssNode, generate, lexer, parse } from 'css-tree';

import type { DesignDeclarations } from '@/lib/designs/format';

type Declaration = DesignDeclarations[number];

// The parts of a font as css-tree knows them, and what each is when a font doesn't say it.
const FONT_PARTS = [
    { property: 'font-style', type: 'font-style', start: 'normal' },
    { property: 'font-variant', type: 'font-variant-css2', start: 'normal' },
    { property: 'font-weight', type: 'font-weight', start: 'normal' },
    { property: 'font-stretch', type: 'font-width-css3', start: 'normal' },
    { property: 'font-size', type: 'font-size', start: 'medium' },
    { property: 'line-height', type: 'line-height', start: 'normal' },
];
const FAMILY = /var\(--(title|body)-font\)$/;

const partsOf = (value: CssNode) => (value.type === 'Value' ? value.children.toArray() : []);
const isVariable = (node: CssNode) => node.type === 'Function' && node.name === 'var';

function marginSides(value: string): Declaration[] | null {
    const parts = partsOf(parse(value, { context: 'value' }));
    if (!parts.length || parts.length > 4 || parts.some(isVariable)) return null;
    const [top, right = top, bottom = top, left = right] = parts.map((part) => generate(part));
    return [
        ['margin-top', top],
        ['margin-right', right],
        ['margin-bottom', bottom],
        ['margin-left', left],
    ];
}

function fontParts(value: string): Declaration[] | null {
    if (value === 'inherit') return [...FONT_PARTS.map(({ property }): Declaration => [property, value]), ['font-family', value]];
    const family = value.match(FAMILY)?.[0];
    // css-tree can't tell the parts of a font with a variable in it, so any name stands in for the last one.
    const parsed = parse(value.replace(FAMILY, 'serif'), { context: 'value' });
    const match = lexer.matchProperty('font', parsed);
    if (!family || match.error) return null;
    const parts = partsOf(parsed);
    return [
        ...FONT_PARTS.map(({ property, type, start }): Declaration => {
            const own = parts.filter((part) => match.isProperty(part, type) || match.isType(part, type));
            return [property, own.map((part) => generate(part)).join(' ') || start];
        }),
        ['font-family', family],
    ];
}

// An element's own "font" and "margin", each part on its own. The host's choices are parts too (textStyle.ts), and when
// one is taken back React empties that part, which would leave a "font" beside it without its size.
export function longhands(declaration: Declaration): Declaration[] {
    const [property, value] = declaration;
    const parts = property === 'margin' ? marginSides(value) : property === 'font' ? fontParts(value) : null;
    return parts ?? [declaration];
}
