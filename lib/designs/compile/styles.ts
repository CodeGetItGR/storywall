import { type Atrule, type CssNode, generate, parse, walk } from 'css-tree';

import { readDeclarations, type StyleReader } from '@/lib/designs/compile/declarations';
import { isRootSelector, selectorList } from '@/lib/designs/compile/selectors';
import { type DesignDeclarations, type DesignMovement, type DesignRule, selectorSchema } from '@/lib/designs/format';

type Conditions = Pick<DesignRule, 'width' | 'hover' | 'still'>;

export type ReadStyles = { rules: DesignRule[]; movements: DesignMovement[] };

// What can't be read comes back as a Raw node, which every reader below refuses.
const parseCss = (css: string, context: string) => parse(css, { context, parseCustomProperty: true });

export function movementNames(css: string): Set<string> {
    const names = new Set<string>();
    walk(parse(css), (node) => {
        if (node.type === 'Atrule' && node.name.toLowerCase() === 'keyframes' && node.prelude) names.add(generate(node.prelude));
    });
    return names;
}

function readMovement(node: Atrule, reader: StyleReader): DesignMovement | null {
    const name = node.prelude && generate(node.prelude);
    if (!name || !/^[a-zA-Z][\w-]*$/.test(name) || !node.block) {
        reader.problems.add('atRule', `@keyframes ${name ?? ''}`);
        return null;
    }
    const steps = node.block.children
        .toArray()
        .flatMap((rule) => (rule.type === 'Rule' ? [{ at: generate(rule.prelude).toLowerCase(), style: readDeclarations(rule.block, reader) }] : []));
    return { name: `dz-${name}`, steps };
}

// "@media (max-width: 600px)" measures the page's own box, "(prefers-reduced-motion: reduce)" follows the app's own
// still state, and "(hover: hover)" stays as it is.
function readConditions(node: Atrule, reader: StyleReader): Conditions | null {
    const query = node.prelude ? generate(node.prelude) : '';
    if (query === '(hover:hover)') return { hover: true };
    if (query === '(prefers-reduced-motion:reduce)') return { still: true };
    if (/^\((min-|max-)?width[:<>=][^()]*\)(and\((min-|max-)?width[:<>=][^()]*\))*$/.test(query.replace(/\s/g, ''))) return { width: query };
    reader.problems.add('atRule', `@media ${query}`);
    return null;
}

function readRules(nodes: CssNode[], conditions: Conditions, reader: StyleReader, out: ReadStyles) {
    for (const node of nodes) {
        if (node.type === 'Comment') continue;
        if (node.type === 'Rule') {
            const selector = selectorList(node.prelude, reader.problems);
            const style = readDeclarations(node.block, reader);
            if (selector && !selectorSchema.safeParse(selector).success) reader.problems.add('selector', selector.slice(0, 80));
            else if (selector && style.length) out.rules.push({ selector, style, ...conditions });
            continue;
        }
        if (node.type !== 'Atrule') {
            reader.problems.add('cssSyntax', generate(node).slice(0, 80));
            continue;
        }
        const name = node.name.toLowerCase();
        if (name === 'keyframes') {
            const movement = readMovement(node, reader);
            if (movement) out.movements.push(movement);
        } else if (name === 'media' && node.block && Object.keys(conditions).length === 0) {
            const inner = readConditions(node, reader);
            if (inner) readRules(node.block.children.toArray(), inner, reader, out);
        } else reader.problems.add('atRule', `@${node.name}`);
    }
}

export function readStyles(css: string, reader: StyleReader): ReadStyles {
    const out: ReadStyles = { rules: [], movements: [] };
    const sheet = parseCss(css, 'stylesheet');
    if (sheet.type === 'StyleSheet') readRules(sheet.children.toArray(), {}, reader, out);
    return out;
}

// An element's own style="…".
export function readInlineStyle(css: string, reader: StyleReader): DesignDeclarations {
    const list = parseCss(css, 'declarationList');
    return list.type === 'DeclarationList' ? readDeclarations(list, reader) : [];
}

// The pictures the outer element draws, which load with the page.
export function rootPictures(rules: readonly DesignRule[]): Set<number> {
    const text = rules
        .filter((rule) => isRootSelector(rule.selector))
        .flatMap((rule) => rule.style.map(([, value]) => value))
        .join(' ');
    return new Set([...text.matchAll(/var\(--p(\d+)\)/g)].map((match) => Number(match[1])));
}
