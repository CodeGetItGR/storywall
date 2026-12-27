import { type CssNode, type Declaration, type DeclarationList, generate, List, walk } from 'css-tree';

import type { ProblemList } from '@/lib/designs/compile/problems';
import { declarationSchema, type DesignDeclarations } from '@/lib/designs/format';

export type StyleReader = {
    problems: ProblemList;
    // A picture's number by its place in the file, "img/tiger.webp".
    pictures: ReadonlyMap<string, number>;
    movements: ReadonlySet<string>;
};

const FUNCTIONS = new Set(
    (
        'var calc min max clamp abs sin cos tan rgb rgba hsl hsla hwb lab lch oklab oklch color color-mix ' +
        'linear-gradient radial-gradient conic-gradient repeating-linear-gradient repeating-radial-gradient repeating-conic-gradient ' +
        'translate translatex translatey translatez translate3d rotate rotatex rotatey rotatez rotate3d scale scalex scaley scalez scale3d skew skewx skewy matrix matrix3d perspective ' +
        'cubic-bezier steps linear blur brightness contrast drop-shadow grayscale hue-rotate invert opacity saturate sepia ' +
        'circle ellipse inset polygon path rect xywh minmax repeat fit-content counter counters'
    ).split(' '),
);
// The design may not change what its container measures, leave the page's flow for good, or run anything.
const REFUSED = /^(container|container-.*|view-transition-.*|anchor-.*|position-.*|all|behavior|-moz-binding|-webkit-user-modify)$/;
const UNITS = new Set('px em rem ch ex lh rlh cap ic deg rad grad turn s ms fr % vw vh svh lvh dvh cqw cqi'.split(' '));
const WIDTH_UNITS = new Set(['vw']);
const HEIGHT_UNITS = new Set(['vh', 'svh', 'lvh', 'dvh']);
const POSITIONS = new Set(['static', 'relative', 'absolute']);
const FONT_WORDS = /^var\(--(title|body)-font\)$/;

function fontProblem(property: string, value: string) {
    if (property === 'font-family') return !FONT_WORDS.test(value) && value !== 'inherit';
    return property === 'font' && value !== 'inherit' && !/\s?var\(--(title|body)-font\)$/.test(value);
}

const listOf = (...nodes: CssNode[]) => new List<CssNode>().fromArray(nodes);

// Changes one value in place, and says whether it may stay.
function readValue(property: string, value: CssNode, { problems, pictures, movements }: StyleReader): boolean {
    let fine = true;
    const refuse = (code: Parameters<ProblemList['add']>[0], detail: string) => {
        problems.add(code, detail);
        fine = false;
    };
    walk(value, (node, item, list) => {
        if (node.type === 'Raw') refuse('value', `${property}: ${node.value}`);
        if (node.type === 'Function' && !FUNCTIONS.has(node.name.toLowerCase())) refuse('value', `${node.name}()`);
        if (node.type === 'Url') {
            const number = pictures.get(node.value);
            if (!number) refuse('address', node.value);
            else if (list)
                list.replace(
                    item,
                    list.createItem({ type: 'Function', name: 'var', children: listOf({ type: 'Identifier', name: `--p${number}` }) }),
                );
        }
        if (node.type === 'Dimension') {
            const unit = node.unit.toLowerCase();
            if (!UNITS.has(unit)) refuse('unit', `${node.value}${node.unit}`);
            // The page is as wide as its container, never as the window: admin draws a phone inside a computer's page.
            if (WIDTH_UNITS.has(unit)) node.unit = 'cqw';
            if (HEIGHT_UNITS.has(unit) && list) {
                const amount: CssNode = { type: 'Number', value: node.value };
                const height: CssNode = { type: 'Function', name: 'var', children: listOf({ type: 'Identifier', name: '--dz-vh' }) };
                list.replace(
                    item,
                    list.createItem({ type: 'Function', name: 'calc', children: listOf(amount, { type: 'Operator', value: '*' }, height) }),
                );
            }
        }
        if (node.type === 'Identifier' && /^animation(-name)?$/.test(property) && movements.has(node.name)) node.name = `dz-${node.name}`;
        if (node.type === 'String' && property === 'content' && /[\p{L}\p{N}]/u.test(node.value)) refuse('contentWords', node.value);
    });
    return fine;
}

function readDeclaration(node: Declaration, reader: StyleReader): DesignDeclarations[number] | null {
    const { problems } = reader;
    const custom = node.property.startsWith('--');
    const property = custom ? node.property : node.property.toLowerCase();
    if (node.important) {
        problems.add('important', property);
        return null;
    }
    if (REFUSED.test(property) || /^--(dz-|p\d)/.test(property)) {
        problems.add('property', property);
        return null;
    }
    if (!readValue(property, node.value, reader)) return null;
    const value = generate(node.value).trim();
    if (property === 'position' && !POSITIONS.has(value)) {
        problems.add('position', value);
        return null;
    }
    if (fontProblem(property, value)) {
        problems.add('font', value);
        return null;
    }
    // The pack's own check, said here so the report names the line and not only the pack.
    if (!declarationSchema.safeParse([property, value]).success) {
        problems.add('value', `${property}: ${value.slice(0, 80)}`);
        return null;
    }
    return [property, value];
}

export function readDeclarations(list: DeclarationList | { children: DeclarationList['children'] }, reader: StyleReader): DesignDeclarations {
    const out: DesignDeclarations = [];
    for (const node of list.children.toArray()) {
        if (node.type === 'Declaration') {
            const read = readDeclaration(node, reader);
            if (read) out.push(read);
            continue;
        }
        // css-tree keeps what it can't read as it was written.
        const text = generate(node);
        reader.problems.add(text.includes('{') ? 'nested' : 'cssSyntax', text.slice(0, 80));
    }
    return out;
}
