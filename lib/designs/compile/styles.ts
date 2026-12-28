import { type Atrule, type CssNode, generate, lexer, parse, walk } from 'css-tree';

import { asWritten, byInvitation, readDeclarations, type StyleReader, UNITS } from '@/lib/designs/compile/declarations';
import type { ProblemList } from '@/lib/designs/compile/problems';
import { isRootSelector, selectorList } from '@/lib/designs/compile/selectors';
import { longhands } from '@/lib/designs/compile/shorthands';
import {
    type DesignDeclarations,
    type DesignMovement,
    designPackSchema,
    type DesignRule,
    isPartSelector,
    isPartStyle,
    selectorSchema,
} from '@/lib/designs/format';

// The pack's own checks, said here so the report names the line and not only the pack.
const { width: widthSchema } = designPackSchema.shape.rules.element.shape;
const { name: movementNameSchema, steps: stepsSchema } = designPackSchema.shape.movements.element.shape;
const { at: stepSchema } = stepsSchema.element.shape;

type Conditions = Pick<DesignRule, 'width' | 'hover' | 'still'>;

export type ReadStyles = { rules: DesignRule[]; movements: DesignMovement[] };

const MAX_OPEN = 100;
const CLOSES: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
// Comments, quoted parts and signs after a backslash. A bracket in one of them opens and closes nothing.
const NO_BRACKETS = /\/\*[\s\S]*?(\*\/|$)|\\[\s\S]|"([^"\\\n\r\f]|\\[\s\S])*"|'([^'\\\n\r\f]|\\[\s\S])*'/g;

// Where too many brackets are open at once, or null.
function tooDeep(css: string): string | null {
    const open: string[] = [];
    for (let at = 0; at < css.length; at += 1) {
        const sign = css[at];
        if (sign === open.at(-1)) open.pop();
        else if (CLOSES[sign]) open.push(CLOSES[sign]);
        if (open.length > MAX_OPEN) return css.slice(Math.max(0, at - 79), at + 1);
    }
    return null;
}

// css-tree calls itself for every open bracket, and so does a browser that parses a page: thousands of them take the tab
// with them. So they are counted in a loop first, and what goes too deep is reported and left out.
export function notTooDeep(css: string, problems: ProblemList): string {
    // As it is written too: around a page's styles two apostrophes are no quotes, and what stands between them counts.
    const deep = tooDeep(css) ?? tooDeep(css.replace(NO_BRACKETS, ''));
    if (deep === null) return css;
    problems.add('cssSyntax', deep);
    return '';
}

// What can't be read comes back as a Raw node, which every reader below refuses.
const parseCss = (css: string, context: string) => parse(css, { context, parseCustomProperty: true });

export function movementNames(css: string): Set<string> {
    const names = new Set<string>();
    walk(parse(css), (node) => {
        if (node.type === 'Atrule' && node.name.toLowerCase() === 'keyframes' && node.prelude) names.add(generate(node.prelude));
    });
    return names;
}

// Words that mean something else in a variable, or in "animation" beside the name. A movement called one of these can't be
// told from it: with @keyframes gold, every --edge: gold would get the movement's new name and be no colour.
const MEANS_MORE =
    '<color>|left|right|top|bottom|center|<easing-function>|infinite|<single-animation-direction>|<single-animation-fill-mode>|<single-animation-play-state>';
const meansMore = (name: string) => lexer.match(MEANS_MORE, name).matched !== null;

function readMovement(node: Atrule, reader: StyleReader): DesignMovement | null {
    const name = node.prelude && generate(node.prelude);
    if (!name || !/^[a-zA-Z]/.test(name) || !movementNameSchema.safeParse(`dz-${name}`).success || meansMore(name) || !node.block) {
        reader.problems.add('atRule', `@keyframes ${name?.slice(0, 80) ?? ''}`);
        return null;
    }
    const steps: DesignMovement['steps'] = [];
    for (const rule of node.block.children.toArray()) {
        if (rule.type !== 'Rule') {
            reader.problems.add('cssSyntax', generate(rule).slice(0, 80));
            continue;
        }
        const at = generate(rule.prelude).toLowerCase();
        if (!stepSchema.safeParse(at).success) reader.problems.add('atRule', `@keyframes ${name} { ${at.slice(0, 80)} }`);
        steps.push({ at, style: readDeclarations(rule.block, reader) });
    }
    return { name: `dz-${name}`, steps };
}

// "(max-width: 600px)", "(600px < width)" or "(600px <= width <= 900px)", without its spaces.
const WIDTH = '\\(((min-|max-)?width[:<>=][^()]*|[\\d.]+[a-zA-Z]*[<>=]+width([<>=]+[^()]*)?)\\)';
const WIDTHS = new RegExp(`^${WIDTH}(and${WIDTH})*$`);

// "@media (max-width: 600px)" measures the page's own box, "(prefers-reduced-motion: reduce)" follows the app's own
// still state, and "(hover: hover)" stays as it is.
function readConditions(node: Atrule, reader: StyleReader): Conditions | null {
    const written = node.prelude ? generate(node.prelude) : '';
    // An invitation is always on a screen, so saying it changes nothing.
    const query = written.replace(/^(only )?screen and /i, '');
    if (query === '(hover:hover)') return { hover: true };
    if (query === '(prefers-reduced-motion:reduce)') return { still: true };
    if (!node.prelude || !WIDTHS.test(query.replace(/\s/g, '')) || !widthSchema.safeParse(query).success) {
        reader.problems.add('atRule', `@media ${written}`);
        return null;
    }
    let fine = true;
    walk(node.prelude, (part) => {
        if (part.type !== 'Dimension' || UNITS.has(part.unit.toLowerCase())) return;
        reader.problems.add('unit', `${part.value}${part.unit}`);
        fine = false;
    });
    return fine ? { width: query } : null;
}

// One rule, or two when its list has the app's parts and the design's own elements: only a part's is written stronger
// (lib/designs/styles.ts), and only a few styles may stand in it.
function rulesFor(selector: string, style: DesignDeclarations, written: string, problems: ProblemList): Pick<DesignRule, 'selector' | 'style'>[] {
    const all = selector.split(', ');
    const parts = all.filter(isPartSelector);
    // With the rule: such a style is fine everywhere else.
    if (parts.length) for (const [property] of style) if (!isPartStyle(property)) problems.add('partStyle', `${written} { ${asWritten(property)} }`);
    const own = all.filter((one) => !isPartSelector(one));
    const onParts = style.map(([property, value]): DesignDeclarations[number] => [property, byInvitation(value)]);
    return [
        { selector: own.join(', '), style },
        { selector: parts.join(', '), style: onParts },
    ].filter((rule) => rule.selector);
}

function readRules(nodes: CssNode[], conditions: Conditions, reader: StyleReader, out: ReadStyles) {
    for (const node of nodes) {
        if (node.type === 'Comment') continue;
        if (node.type === 'Rule') {
            const selector = selectorList(node.prelude, reader.problems);
            const style = readDeclarations(node.block, reader);
            if (selector && !selectorSchema.safeParse(selector).success) reader.problems.add('selector', selector.slice(0, 80));
            else if (selector && style.length)
                out.rules.push(
                    ...rulesFor(selector, style, generate(node.prelude).slice(0, 80), reader.problems).map((rule) => ({ ...rule, ...conditions })),
                );
            continue;
        }
        if (node.type !== 'Atrule') {
            reader.problems.add('cssSyntax', generate(node).slice(0, 80));
            continue;
        }
        const name = node.name.toLowerCase();
        const always = Object.keys(conditions).length === 0;
        if (name === 'keyframes' && !always) {
            // A pack's movement counts for everybody, so this one would replace the usual one of the same name.
            reader.problems.add('atRule', `@media { @keyframes ${node.prelude ? generate(node.prelude) : ''} }`);
        } else if (name === 'keyframes') {
            const movement = readMovement(node, reader);
            if (movement) out.movements.push(movement);
        } else if (name === 'media' && node.block && always) {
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
    const list = parseCss(notTooDeep(css, reader.problems), 'declarationList');
    return list.type === 'DeclarationList' ? readDeclarations(list, reader).flatMap(longhands) : [];
}

// The pictures the outer element draws, which load with the page.
export function rootPictures(rules: readonly DesignRule[]): Set<number> {
    const text = rules
        .filter((rule) => isRootSelector(rule.selector))
        .flatMap((rule) => rule.style.map(([, value]) => value))
        .join(' ');
    return new Set([...text.matchAll(/var\(--p(\d+)\)/g)].map((match) => Number(match[1])));
}
