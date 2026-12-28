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
const REFUSED =
    /^(container|container-.*|view-transition-.*|anchor-.*|position-.*|all|behavior|-moz-binding|-webkit-user-modify|-webkit-text-fill-color)$/;
// No rem or rlh: they would follow the app's page, not the size the design gives its own.
export const UNITS = new Set('px em ch ex lh cap ic deg rad grad turn s ms fr % vw vh svh lvh dvh cqw cqi'.split(' '));
const WIDTH_UNITS = new Set(['vw']);
const HEIGHT_UNITS = new Set(['vh', 'svh', 'lvh', 'dvh']);
const POSITIONS = new Set(['static', 'relative', 'absolute']);
const FONT_WORDS = /^var\(--(title|body)-font\)$/;
// The app sets these itself: a picture's address, the screen's height, the host's pair of fonts.
const APP_VARIABLES = /^--(dz-|p\d|(title|body)-font$)/;
// These it sets for the design's styles to read, or reads itself, as with the stars.
const SHARED_VARIABLES = /^--(i|count|x|y|time|item-color|burst-.+)$/;
// Where a style draws a quoted text, or can: a variable may end up in any of them.
const DRAWS_TEXT = /^(--.*|content|quotes|list-style(-type)?|(-webkit-)?(text-emphasis(-style)?|hyphenate-character))$/;
const NAMES_MOVEMENT = /^(--.*|(-webkit-)?animation(-name)?)$/;
// Signs that could end a rule, or the styles themselves. In a quoted text each is written by its number.
const ENDS_STYLES = /[<>{};@]/g;

// The app has variables too, such as --card, on the page around a design. With a name of its own, one that the designer
// leaves unset stays unset, and one they set changes nothing in the app's parts.
const ownVariable = (name: string) => (APP_VARIABLES.test(name) || SHARED_VARIABLES.test(name) ? name : name.replace('--', '--my-'));
export const ownVariables = (value: string) =>
    value.replace(/(\bvar\(\s*)(--[\w-]+)/gi, (_, start: string, name: string) => start + ownVariable(name));
// As the designer wrote them, for the report.
export const asWritten = (text: string) => text.replaceAll('--my-', '--');

// Some of the app's own parts stand in a box that is measured too, and in there cqw is that box's width. --dz-vw is the
// invitation's everywhere (design.css). A variable may end up on a part.
export const byInvitation = (value: string) => value.replace(/(^|[\s,(*/])([+-]?[\d.]+(?:e[+-]?\d+)?)cq[wi]\b/gi, '$1calc($2*var(--dz-vw))');

function fontProblem(property: string, value: string, node: CssNode) {
    if (property === 'font-family') return !FONT_WORDS.test(value) && value !== 'inherit';
    if (property !== 'font' || value === 'inherit') return false;
    // "17px Arial, var(--body-font)" ends well and still names a font.
    const list = node.type === 'Value' && node.children.some((part) => part.type === 'String' || (part.type === 'Operator' && part.value === ','));
    return list || !/\s?var\(--(title|body)-font\)$/.test(value);
}

const listOf = (...nodes: CssNode[]) => new List<CssNode>().fromArray(nodes);

// Changes one value in place, and says whether it may stay.
function readValue(property: string, value: CssNode, { problems, pictures, movements }: StyleReader): boolean {
    let fine = true;
    const refuse = (code: Parameters<ProblemList['add']>[0], detail: string) => {
        problems.add(code, detail);
        fine = false;
    };
    walk(value, function (node, item, list) {
        if (node.type === 'Raw') refuse('value', `${property}: ${node.value}`);
        if (node.type === 'Function' && !FUNCTIONS.has(node.name.toLowerCase())) refuse('value', `${node.name}()`);
        if (node.type === 'Url') {
            const number = pictures.get(node.value);
            if (!number) refuse(node.value.startsWith('img/') ? 'pictureMissing' : 'address', node.value);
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
        if (node.type === 'Identifier' && NAMES_MOVEMENT.test(property) && movements.has(node.name)) node.name = `dz-${node.name}`;
        if (node.type !== 'String') return;
        // A drawing's points are letters and digits too: path("M0 0h9").
        const drawn = DRAWS_TEXT.test(property) && this.function?.name.toLowerCase() !== 'path';
        if (drawn && /[\p{L}\p{N}]/u.test(node.value)) refuse('contentWords', node.value);
        // animation: "pop" is the movement pop too.
        else if (list && NAMES_MOVEMENT.test(property) && movements.has(node.value))
            list.replace(item, list.createItem({ type: 'Identifier', name: `dz-${node.value}` }));
    });
    return fine;
}

function readDeclaration(node: Declaration, reader: StyleReader): DesignDeclarations[number] | null {
    const { problems } = reader;
    const custom = node.property.startsWith('--');
    const property = custom ? node.property : node.property.toLowerCase();
    // css-tree takes "h2:hover { … }" for a style called h2.
    if (!custom && node.value.type === 'Raw' && node.value.value.includes('{')) {
        problems.add('nested', generate(node).slice(0, 80));
        return null;
    }
    if (node.important) {
        problems.add('important', property);
        return null;
    }
    if (REFUSED.test(property) || APP_VARIABLES.test(property)) {
        problems.add('property', property);
        return null;
    }
    // No picture as a cursor, and a variable may hold one.
    const written = generate(node.value);
    if (property === 'cursor' && /(url|var)\(/i.test(written)) {
        problems.add('value', `cursor: ${written.slice(0, 80)}`);
        return null;
    }
    if (!readValue(property, node.value, reader)) return null;
    const read = generate(node.value)
        .trim()
        .replace(/"[^"]*"/g, (quoted) => quoted.replace(ENDS_STYLES, (sign) => `\\${sign.charCodeAt(0).toString(16)} `));
    const value = custom ? byInvitation(read) : read;
    if (property === 'position' && !POSITIONS.has(value)) {
        problems.add('position', value);
        return null;
    }
    if (fontProblem(property, value, node.value)) {
        problems.add('font', value);
        return null;
    }
    // The pack's own check, said here so the report names the line and not only the pack.
    const compiled = declarationSchema.safeParse([custom ? ownVariable(property) : property, ownVariables(value)]);
    if (compiled.success) return compiled.data;
    problems.add('value', `${property}: ${value.slice(0, 80)}`);
    return null;
}

export function readDeclarations(list: DeclarationList | { children: DeclarationList['children'] }, reader: StyleReader): DesignDeclarations {
    const out: DesignDeclarations = [];
    for (const node of list.children.toArray()) {
        if (node.type === 'Declaration') {
            const read = readDeclaration(node, reader);
            if (read) out.push(read);
            continue;
        }
        // css-tree keeps what it can't read as it was written, a semicolon too many included.
        const text = generate(node);
        if (/^[;\s]*$/.test(text)) continue;
        reader.problems.add(text.includes('{') ? 'nested' : 'cssSyntax', text.slice(0, 80));
    }
    return out;
}
