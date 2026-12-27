import { type CssNode, generate, parse, type Selector } from 'css-tree';

import type { ProblemList } from '@/lib/designs/compile/problems';
import { APP_MARKS, isDesignMark, markClass } from '@/lib/designs/contract';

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

type Part = { text: string; root: boolean };

function attribute(node: Extract<CssNode, { type: 'AttributeSelector' }>, problems: ProblemList): string | null {
    const name = node.name.name;
    const value = node.value && (node.value.type === 'String' ? node.value.value : node.value.name);
    if ((APP_MARKS as readonly string[]).includes(name) && (!node.matcher || node.matcher === '=')) return generate(node);
    const mark = name.replace(/^data-/, '');
    if (name.startsWith('data-') && isDesignMark(mark) && (!node.matcher || (node.matcher === '=' && NAME.test(value ?? ''))))
        return `.${markClass(mark, value ?? '')}`;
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
                    const inner = node.children.toArray().map((list) => selectorList(list, problems));
                    if (inner.some((text) => text === null)) return null;
                    rest += `:${node.name}(${inner.join().replaceAll(', ', ',')})`;
                } else if (PLAIN.has(node.name)) {
                    const nth = node.children?.first;
                    if (nth?.type === 'Nth' && nth.selector) {
                        // :nth-child(2 of .card)
                        const of = selectorList(nth.selector, problems);
                        if (of === null) return null;
                        rest += `:${node.name}(${generate(nth.nth)} of ${of.replaceAll(', ', ',')})`;
                    } else rest += generate(node);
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

function oneSelector(selector: Selector, problems: ProblemList): string | null {
    const parts: Part[] = [];
    const joins: string[] = [];
    let current: CssNode[] = [];
    const close = () => {
        const part = compound(current, problems);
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
    if (!close()) return null;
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

export function selectorList(node: CssNode, problems: ProblemList): string | null {
    if (node.type !== 'SelectorList') {
        problems.add('selector', generate(node));
        return null;
    }
    const all = node.children.toArray().map((selector) => (selector.type === 'Selector' ? oneSelector(selector, problems) : null));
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
