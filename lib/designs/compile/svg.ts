import { ownVariables } from '@/lib/designs/compile/declarations';
import type { ProblemList } from '@/lib/designs/compile/problems';
import { DRAWING_ATTRIBUTES, type DrawingAttribute, isDrawingTag } from '@/lib/designs/contract';
import { type DesignNode, drawingValueSchema } from '@/lib/designs/format';

// Drawings inside the page: which elements and attributes of an <svg> pass. Whatever else one can hold (a script, a
// link, a picture from another address, HTML) isn't on the lists.

// strokeWidth in React is stroke-width in the page. The browser itself writes viewBox as React does.
const inPage = (name: string) => name.replace(/^(stroke|fill)([A-Z])/, (_, of: string, first: string) => `${of}-${first.toLowerCase()}`);
const NAMES: ReadonlyMap<string, DrawingAttribute> = new Map(DRAWING_ATTRIBUTES.map((name) => [inPage(name), name]));

// What drawing programs add and a page doesn't read: names of formats, and clip-rule, which only counts in a clipPath.
const SAYS_NOTHING = new Set(['xmlns', 'xmlns:xlink', 'xml:space', 'version', 'clip-rule']);

// A size by the app's page or by the window. In a style the first is refused and the second becomes the invitation's
// (declarations.ts). An attribute would keep both. A path has letters after its numbers too, and no sizes.
const WRONG_SIZE = /(?:^|[\s,(+-])([\d.]+(?:e[+-]?\d+)?(?:r(?:em|lh|ex|ch|cap|ic)|[sld]?v(?:w|h|i|b|min|max)|cq(?:h|b|min|max)))(?![\w-])/i;

// Shapes stand inside an <svg>, and nothing else does.
export const isOutOfPlace = (tag: string, inDrawing: boolean) => (inDrawing ? !isDrawingTag(tag) : isDrawingTag(tag) && tag !== 'svg');

export function readDrawingAttribute(node: DesignNode, name: string, value: string, add: ProblemList['add']) {
    if (SAYS_NOTHING.has(name)) return;
    const known = NAMES.get(name);
    if (!known) {
        add('drawing', `${name} (${node.tag})`);
        return;
    }
    const wrong = drawingValueSchema.safeParse(value).error?.issues.map(({ code }) => code) ?? [];
    const start = `${name}="${value.slice(0, 80)}"`;
    // The start of a path that is only too long looks right.
    if (wrong.includes('too_big')) add('tooBig', `${start} (${node.tag})`);
    if (wrong.some((code) => code !== 'too_big')) add('drawing', start);
    const size = known === 'd' ? undefined : value.match(WRONG_SIZE)?.[1];
    if (size) add('unit', size);
    if (!wrong.length) node.draw = { ...node.draw, [known]: ownVariables(value) };
}
