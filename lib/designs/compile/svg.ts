import type { ProblemList } from '@/lib/designs/compile/problems';
import { DRAWING_ATTRIBUTES, type DrawingAttribute, isDrawingTag } from '@/lib/designs/contract';
import { type DesignNode, drawingValueSchema } from '@/lib/designs/format';

// Drawings inside the page: which elements and attributes of an <svg> pass. Whatever else one can hold (a script, a
// link, a picture from another address, HTML) isn't on the lists.

// strokeWidth in React is stroke-width in the page. The browser itself writes viewBox as React does.
const inPage = (name: string) => name.replace(/^(stroke|fill)([A-Z])/, (_, of: string, first: string) => `${of}-${first.toLowerCase()}`);
const NAMES: ReadonlyMap<string, DrawingAttribute> = new Map(DRAWING_ATTRIBUTES.map((name) => [inPage(name), name]));

// Shapes stand inside an <svg>, and nothing else does.
export const isOutOfPlace = (tag: string, inDrawing: boolean) => (inDrawing ? !isDrawingTag(tag) : isDrawingTag(tag) && tag !== 'svg');

export function readDrawingAttribute(node: DesignNode, name: string, value: string, add: ProblemList['add']) {
    const known = NAMES.get(name);
    if (!known) add('drawing', `${name} (${node.tag})`);
    else if (!drawingValueSchema.safeParse(value).success) add('drawing', `${name}="${value.slice(0, 80)}"`);
    else node.draw = { ...node.draw, [known]: value };
}
