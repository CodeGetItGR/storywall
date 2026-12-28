import { type CssNode, generate, parse, type Selector } from 'css-tree';

import type { ProblemList } from '@/lib/designs/compile/problems';
import { APP_MARKS, isDesignMark, isOtherMark, markClass, PART_NAMES, PART_STATES } from '@/lib/designs/contract';
import { IN_PART } from '@/lib/designs/format';

// A designer's selector as the page uses it. Names get the design's own prefix, and a part without a name only
// matches the design's elements, so its styles can't reach the app. :where() adds no strength.

const ROOT = '.dz_root';
const WITH_LIST = new Set(['has', 'is', 'where', 'not']);
const PLAIN = new Set([
    'first-child',
    'last-child',
    'only-child',
    'nth-child',
    'nth-last-child',
    'first-of-type',
    'last-of-type',
    'nth-of-type',
    'nth-last-of-type',
    'only-of-type',
    'empty',
    'hover',
    'active',
    'focus',
    'focus-visible',
    'focus-within',
]);
const PSEUDO_ELEMENTS = new Set(['before', 'after']);
// Anything else in a name (a comma, a space, a backslash) could turn one selector into two.
const NAME = /^[\w-]{1,60}$/;
const TYPE = /^(\*|[a-z][a-z0-9]*)$/i;

// Gold specks come after a section's own elements (Dust). Counted from the end, only the design's own count there. As strong as
// what the designer wrote.
const FROM_END = new Set(['last-child', 'only-child', 'nth-last-child']);
const IN_DUST = ':where([data-burst=dust] > *)';
function fromEnd(name: string, nth?: string): string {
    const plain = nth ? `:${name}(${nth})` : `:${name}`;
    const last = `:nth-last-child(${nth ?? 1} of :where(.dz))`;
    return `:is(${plain}:not(${IN_DUST}),${IN_DUST}${name === 'only-child' ? `:first-child:where(${last})` : last})`;
}

type Part = { text: string; root: boolean };
type ReadPart = (nodes: CssNode[], problems: ProblemList) => Part | null;

const isPartName = (node: CssNode | undefined) => node?.type === 'AttributeSelector' && node.name.name === 'data-part';

function attribute(node: Extract<CssNode, { type: 'AttributeSelector' }>, problems: ProblemList): string | null {
    const name = node.name.name;
    const value = node.value && (node.value.type === 'String' ? node.value.value : node.value.name);
    // These two are only on the app's own parts, which a selector can end on (appPart) and never pass through.
    const isOfPart = name === 'data-part' || name === 'data-selected';
    if (!isOfPart && (APP_MARKS as readonly string[]).includes(name) && (!node.matcher || node.matcher === '=')) return generate(node);
    const mark = name.replace(/^data-/, '');
    const isKnown = !node.matcher || (node.matcher === '=' && NAME.test(value ?? '') && !isOtherMark(mark, value ?? ''));
    if (name.startsWith('data-') && isDesignMark(mark) && isKnown) return `.${markClass(mark, value ?? '')}`;
    problems.add('selector', generate(node));
    return null;
}

// One element's part of a selector: h2, .card[data-seen], :root.
function compound(nodes: CssNode[], problems: ProblemList): Part | null {
    let type = '';
    let root = false;
    let named = false;
    let pseudoElement = '';
    let rest = '';
    const refuse = (node: CssNode) => {
        problems.add('selector', generate(node));
        return null;
    };
    for (const node of nodes) {
        switch (node.type) {
            case 'TypeSelector':
                if (!TYPE.test(node.name)) return refuse(node);
                if (node.name === 'html' || node.name === 'body') {
                    root = true;
                    // As strong as the element's name was.
                    type = 'div:where(.dz_root)';
                } else type = node.name;
                break;
            case 'ClassSelector':
            case 'IdSelector':
                if (!NAME.test(node.name)) return refuse(node);
                named = true;
                rest += `${node.type === 'ClassSelector' ? '.' : '#'}dz-${node.name}`;
                break;
            case 'AttributeSelector': {
                const text = attribute(node, problems);
                if (text === null) return null;
                rest += text;
                break;
            }
            case 'PseudoClassSelector':
                if (node.name === 'root') {
                    root = true;
                    rest += ROOT;
                } else if (WITH_LIST.has(node.name) && node.children) {
                    const inner = node.children.toArray().map((list) => selectorList(list, problems, compound));
                    if (inner.some((text) => text === null)) return null;
                    rest += `:${node.name}(${inner.join().replaceAll(', ', ',')})`;
                } else if (PLAIN.has(node.name)) {
                    const nth = node.children?.first;
                    if (nth?.type === 'Nth' && nth.selector) {
                        // :nth-child(2 of .card)
                        const of = selectorList(nth.selector, problems, compound);
                        if (of === null) return null;
                        rest += `:${node.name}(${generate(nth.nth)} of ${of.replaceAll(', ', ',')})`;
                    } else rest += FROM_END.has(node.name) ? fromEnd(node.name, nth ? generate(nth) : undefined) : generate(node);
                } else return refuse(node);
                break;
            case 'PseudoElementSelector':
                if (!PSEUDO_ELEMENTS.has(node.name)) return refuse(node);
                pseudoElement = generate(node);
                break;
            default:
                return refuse(node);
        }
    }
    if (root && named) {
        // <html> and <body> aren't in the pack, so neither are their classes.
        problems.add('selector', nodes.map((node) => generate(node)).join(''));
        return null;
    }
    const where = root || named ? '' : ':where(.dz)';
    return { text: `${type}${rest}${where}${pseudoElement}`, root };
}

// One of the app's own parts: its name, and the states it can be in.
function appPart(nodes: CssNode[], problems: ProblemList): Part | null {
    const [name, ...states] = nodes.map((node) => generate(node));
    const part = PART_NAMES.find((one) => [`[data-part="${one}"]`, `[data-part=${one}]`].includes(name));
    if (part && states.every((state) => (PART_STATES as readonly string[]).includes(state)))
        return { text: `[data-part="${part}"]${states.join('')}${IN_PART}`, root: false };
    problems.add('selector', [name, ...states].join(''));
    return null;
}

// What a rule is about: an element of the design's own, or one of the app's parts.
const target: ReadPart = (nodes, problems) => (nodes.some(isPartName) ? appPart : compound)(nodes, problems);

function oneSelector(selector: Selector, problems: ProblemList, readLast: ReadPart): string | null {
    const parts: Part[] = [];
    const joins: string[] = [];
    let current: CssNode[] = [];
    const close = (read: ReadPart = compound) => {
        const part = read(current, problems);
        current = [];
        if (part) parts.push(part);
        return part !== null;
    };
    for (const node of selector.children.toArray()) {
        if (node.type !== 'Combinator') {
            current.push(node);
            continue;
        }
        // ":has(> img)" starts with a join.
        if (current.length === 0 && parts.length === 0) parts.push({ text: '', root: false });
        else if (!close()) return null;
        joins.push(node.name.trim() ? ` ${node.name} ` : ' ');
    }
    if (!close(readLast)) return null;
    // "html body .card": both names are the same element here, so only the last one stays.
    const from = parts.findLastIndex((part) => part.root);
    const first = Math.max(from, 0);
    if (from > 0 && !parts.slice(0, from).every((part) => part.root)) {
        problems.add('selector', generate(selector));
        return null;
    }
    return parts
        .slice(first)
        .reduce((text, part, index) => (index === 0 ? part.text : text + joins[first + index - 1] + part.text), '')
        .trim();
}

// The selectors inside :has(), :is(), :where() and :not() are read with "compound": only a rule's own can end on a part.
export function selectorList(node: CssNode, problems: ProblemList, readLast: ReadPart = target): string | null {
    if (node.type !== 'SelectorList') {
        problems.add('selector', generate(node));
        return null;
    }
    const all = node.children.toArray().map((selector) => (selector.type === 'Selector' ? oneSelector(selector, problems, readLast) : null));
    return all.includes(null) ? null : all.join(', ');
}

// Whether a rule is about the design's outer element itself, or a part of it such as body::before.
export function isRootSelector(selector: string): boolean {
    const all = parse(selector, { context: 'selectorList' });
    if (all.type !== 'SelectorList') return false;
    return all.children.some((one) => {
        const nodes = one.type === 'Selector' ? one.children.toArray() : [];
        const last = nodes.slice(nodes.findLastIndex((node) => node.type === 'Combinator') + 1);
        return last.some((node) => generate(node).includes(ROOT));
    });
}
