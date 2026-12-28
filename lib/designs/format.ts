import { z } from 'zod';

import {
    DESIGN_MARKS,
    DESIGN_SECTIONS,
    type DesignTag,
    DRAWING_ATTRIBUTES,
    DRAWING_TAGS,
    type DrawingAttribute,
    HTML_TAGS,
    isDrawingTag,
    PART_NAMES,
    PART_STATES,
} from '@/lib/designs/contract';
import { lineCounter } from '@/lib/designs/gridLines';

// A compiled design: what the page draws. It holds no HTML, no script and no address, only allowed elements, styles
// split into rules, and picture numbers (docs/superpowers/specs/2026-12-26-invitation-design-packs-design.md).

export const DESIGN_FORMAT = 1;

// Not only spaces: a picture's description and a heading must say something.
const wordSchema = z.string().min(1).max(500).regex(/\S/);
const words = z.object({ el: wordSchema, en: wordSchema }).strict();
export type DesignWords = z.infer<typeof words>;

const nameSchema = z.string().regex(/^[a-zA-Z][\w-]{0,60}$/);
const pictureIdSchema = z.string().regex(/^p-[0-9a-f]{20}$/);
const colorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const classSchema = z.string().regex(/^dz-[\w-]{1,80}$/);
// How long a game lasts: 5 to 60.
export const secondsSchema = z.string().regex(/^([5-9]|[1-5]\d|60)$/);
// The class of a mark, such as dz_text-name. The app's other classes, such as dz_frame, are never in a pack.
const MARK_CLASS = `dz_(${DESIGN_MARKS.join('|')})(-([a-zA-Z][\\w-]{0,60}|\\d\\d?))?`;
const markClassSchema = z.string().regex(new RegExp(`^${MARK_CLASS}$`));

// A quoted part may hold any sign, so it is taken out before anything is looked for.
const withoutQuotes = (text: string) => text.replace(/"[^"\n\r\f]*"|'[^'\n\r\f]*'/g, '');

// What stands outside a text's quotes and brackets, or null when one of them isn't closed.
function outsideBrackets(text: string): string | null {
    const open: string[] = [];
    let outside = '';
    for (const sign of withoutQuotes(text)) {
        if (sign === '"' || sign === "'") return null;
        if (sign === '(' || sign === '[') open.push(sign === '(' ? ')' : ']');
        else if (sign === ')' || sign === ']') {
            if (open.pop() !== sign) return null;
        } else if (!open.length) outside += sign;
    }
    return open.length ? null : outside;
}

// No character that could end a rule or the style element, nothing left open that would swallow the rules after it, and
// no address. A picture is always var(--p1). In a quoted text the compiler writes such a character by its number, "\3e ".
// The pattern says what a style may not hold: the server runs it too, and Java stops at a group repeated 4,000 times.
const cssValueSchema = z
    .string()
    .max(4000)
    .regex(/^(?![\s\S]*([<>{};@]|\\(?!(3b|3c|3e|40|7b|7d) )))/)
    .refine((value) => !/url\(|image-set|expression\(/i.test(value), 'Address in a style')
    .refine((value) => outsideBrackets(value) !== null && !withoutQuotes(value).includes('/*'), 'Style left open');
// React writes an element's own styles as fields of the browser's style object. That one has more fields than styles:
// "css-text" would set any style at all, and "length" stops the page. A designer's --name has up to 60 letters, and --my-name
// is what the compiler makes of it.
const cssPropertySchema = z
    .string()
    .regex(/^(?!(css|get|set|remove|has|is|to|property)-|(length|item|constructor|parent-rule|value-of)$)(--[\w-]{1,63}|-?[a-z][a-z-]{1,60})$/);
// A grid of a million lines is one short word, and an iPhone never finishes it.
const MAX_GRID_LINES = 120;
// Without what the design's variables hold, which only the whole pack says (tooManyLines).
const linesWritten = lineCounter();
const gridFits = (property: string, value: string, linesIn = linesWritten) => !property.startsWith('grid') || linesIn(value) <= MAX_GRID_LINES;
const POSITIONS = ['static', 'relative', 'absolute'];
// Property and value, in the order they were written: a later one wins. What the host chose for a text wins over all of
// them, and nothing leaves its section.
export const declarationSchema = z
    .tuple([cssPropertySchema, cssValueSchema])
    .refine(([property, value]) => !/!\s*important/i.test(value) && (property !== 'position' || POSITIONS.includes(value)), 'Style not allowed')
    .refine(([property, value]) => gridFits(property, value), 'Grid too big');
const declarationsSchema = z.array(declarationSchema).max(200);
export type DesignDeclarations = z.infer<typeof declarationsSchema>;

// The app's own parts, such as a form or a button, and nothing else inside them.
export const IN_PART = ':where(.dz_part *)';
export const isPartSelector = (selector: string) => selector.endsWith(IN_PART);
const escaped = (text: string) => text.replace(/[[\]().*]/g, '\\$&');
const PART = new RegExp(`(^|[\\s>+~])\\[data-part="(${PART_NAMES.join('|')})"\\](${PART_STATES.map(escaped).join('|')})*${escaped(IN_PART)}$`);
// What a design may change on them: their look, never where they stand or whether they show.
const PART_STYLES =
    /^(color|background(-.+)?|border(-.+)?|box-shadow|font(-.+)?|letter-spacing|line-height|text-transform|text-shadow|text-decoration(-.+)?|padding(-.+)?)$/;
export const isPartStyle = (property: string) => PART_STYLES.test(property);

// A name of the app's own, such as .dz_cut, the box that cuts what leaves the page. A design names only its marks and its root.
const APP_NAME = new RegExp(`[.#]dz_(?!root(?![\\w-]))(?!${MARK_CLASS.slice(3)}(?![\\w-]))`);

// Whether the element a selector ends on is one only a design has: it has a dz- name or a mark's, or is held by :where(.dz)
// or :where(.dz_root). A name anywhere else, as in "nav:not(.dz-a)" or ".dz-a button", says nothing about that element.
// Or it is one of the app's own parts, by its name.
function endsInDesign(selector: string): boolean {
    // The design's frame is written before it (styles.ts), and "~ .dz_frame" would be another design beside that one.
    if (/^\s*[>+~|]/.test(selector)) return false;
    const outside = outsideBrackets(selector.replace(/:where\(\.dz(_root)?\)/g, '.dz-'));
    if (outside === null || outside.includes(',')) return false;
    if (APP_NAME.test(withoutQuotes(isPartSelector(selector) ? selector.slice(0, -IN_PART.length) : selector))) return false;
    return isPartSelector(selector) ? PART.test(selector) : /[.#]dz[-_][^\s>+~|]*$/.test(outside);
}

// Selectors are parted by ", " and nothing else in them is. Each ends on an element of the design, so none can reach
// the rest of the app.
export const selectorSchema = z
    .string()
    .max(1000)
    .regex(/^[^<{};@\\/]*$/)
    .refine((all) => all.split(', ').every(endsInDesign), 'Selector outside the design');
const widthSchema = z
    .string()
    .max(120)
    .regex(/^[\w\s().:<>=-]*$/)
    .refine((width) => outsideBrackets(width) !== null, 'Width left open');

const ruleSchema = z
    .object({
        selector: selectorSchema,
        style: declarationsSchema,
        // Only while the page is this wide, only with a mouse, only with movement off.
        width: widthSchema.optional(),
        hover: z.literal(true).optional(),
        still: z.literal(true).optional(),
    })
    .strict()
    // A rule for the app's parts is written stronger than the app's own (styles.ts), so it holds nothing else.
    .refine(({ selector, style }) => {
        const targets = selector.split(', ').map(isPartSelector);
        return !targets.includes(true) || (!targets.includes(false) && style.every(([property]) => isPartStyle(property)));
    }, 'Style not for a part');
export type DesignRule = z.infer<typeof ruleSchema>;

const movementSchema = z
    .object({
        name: classSchema,
        steps: z.array(z.object({ at: z.string().regex(/^[\d.%, a-z]{1,200}$/), style: declarationsSchema }).strict()).max(100),
    })
    .strict();
export type DesignMovement = z.infer<typeof movementSchema>;

// A drawing's points, colours and sizes. Without a quote, a colon or a bracket of any other kind, it can't be more.
export const drawingValueSchema = z
    .string()
    .max(4000)
    .regex(/^[a-zA-Z\d.,()#%+\s-]*$/)
    .refine((value) => !/url\(/i.test(value), 'Address in a drawing');

export type DesignNode = {
    tag: DesignTag;
    classes?: string[];
    id?: string;
    style?: DesignDeclarations;
    marks?: Partial<Record<(typeof DESIGN_MARKS)[number], string>>;
    // An <img>'s picture.
    picture?: string;
    // What an <svg> or one of its shapes says about itself.
    draw?: Partial<Record<DrawingAttribute, string>>;
    // A space stands before it in the page: without one, two texts on the same line would run together.
    space?: true;
    children?: DesignNode[];
};

// Whether the app puts something in the element: a text, a photo, a part of its own, a list or a game.
const FILLED = ['text', 'photo', 'app', 'each', 'game'] as const;
const isFilled = (marks: DesignNode['marks'] = {}) => FILLED.some((mark) => marks[mark] !== undefined);
const holds = (mark: 'each' | 'game', nodes: DesignNode[] = []): boolean =>
    nodes.some(({ marks, children }) => marks?.[mark] !== undefined || holds(mark, children));

const marksSchema = z
    .partialRecord(z.enum(DESIGN_MARKS), z.union([z.literal(''), nameSchema, secondsSchema]))
    // Only the seconds are a number.
    .refine((marks) => Object.entries(marks).every(([mark, value]) => (mark === 'seconds') === secondsSchema.safeParse(value).success), 'Seconds');

const nodeSchema: z.ZodType<DesignNode> = z.lazy(() =>
    z
        .object({
            tag: z.enum([...HTML_TAGS, ...DRAWING_TAGS]),
            classes: z
                .array(z.union([classSchema, markClassSchema]))
                .max(30)
                .optional(),
            id: classSchema.optional(),
            style: declarationsSchema.optional(),
            marks: marksSchema.optional(),
            picture: pictureIdSchema.optional(),
            draw: z.partialRecord(z.enum(DRAWING_ATTRIBUTES), drawingValueSchema).optional(),
            space: z.literal(true).optional(),
            children: z.array(nodeSchema).max(500).optional(),
        })
        .strict()
        // React throws on a <br> or an <img> with something in it, and a drawing shows nothing but its shapes.
        .refine(({ tag, marks, children }) => {
            if (tag === 'br' || tag === 'img') return !children && !isFilled(marks);
            return !isDrawingTag(tag) || !isFilled(marks);
        }, 'Something in an element that holds nothing')
        .refine(
            ({ tag, draw, children = [] }) =>
                (!draw || isDrawingTag(tag)) && children.every((child) => child.tag === 'svg' || isDrawingTag(child.tag) === isDrawingTag(tag)),
            'Drawing out of place',
        )
        // Everybody would be drawn again for everybody, at every level.
        .refine(({ marks, children }) => marks?.each === undefined || !holds('each', children), 'List inside a list')
        // Every balloon would hold all the balloons.
        .refine(({ marks, children }) => marks?.game === undefined || !holds('game', children), 'Game inside a game'),
);

const MAX_ELEMENTS = 2000;
const MAX_DEPTH = 100;
// Counted in a loop before nodeSchema reads the tree: that one calls itself, and throws on a tree that is deep enough.
function treeFits(sections: unknown): boolean {
    let level: unknown[] = Object.values(sections ?? {});
    let count = 0;
    for (let depth = 0; level.length; depth += 1) {
        count += level.length;
        if (count > MAX_ELEMENTS || depth === MAX_DEPTH) return false;
        level = level.flatMap((node) => (node as Partial<DesignNode> | null)?.children ?? []);
    }
    return true;
}

const pictureSchema = z
    .object({
        // Its number in the styles: 12 is var(--p12).
        number: z.number().int().min(1).max(120),
        width: z.number().int().min(1).max(4096),
        height: z.number().int().min(1).max(4096),
        alt: words,
        // Drawn by the outer element's styles, so it loads with the page and not with a section.
        root: z.literal(true).optional(),
    })
    .strict();
export type DesignPicture = z.infer<typeof pictureSchema>;

// What the guest opens before the page: two halves of a curtain, what hangs along its top, and a line on it.
const openingSchema = (picture: z.ZodString) =>
    z
        .object({
            id: z.literal('curtain'),
            pictures: z.object({ curtain: picture, trim: picture.optional() }).strict(),
            text: words.optional(),
        })
        .strict();

// Measured on 2,000 elements that all differ and all use them: 2 to 4 seconds on a computer at the most.
const MAX_WRITTEN_OUT = 300_000;
const MAX_IN_ONE_STYLE = 10_000;
const longest = (lengths: Map<string, number>) => [...lengths].reduce((most, one) => (one[1] > most[1] ? one : most), ['', 0])[0];
// A drawing's attributes are styles too: fill="var(--red)".
const stylesIn = ({ style = [], draw = {}, children = [] }: DesignNode): DesignDeclarations => [
    ...style,
    ...Object.entries(draw),
    ...children.flatMap(stylesIn),
];
// Everything the design sets, on whatever it is.
// Every style in a design, the ones its movements go through too.
export const designStyles = ({
    rules,
    movements,
    sections,
}: {
    rules: DesignRule[];
    movements: DesignMovement[];
    sections: object;
}): DesignDeclarations => [
    ...[...rules, ...movements.flatMap(({ steps }) => steps)].flatMap(({ style }) => style),
    ...Object.values(sections).flatMap(stylesIn),
];
// The browser writes a variable out wherever it is used. A few that each hold ten of the one before come to more text
// than a phone gets through. Gives the one that takes too much, or null when all of them fit.
function tooLongVariable(styles: DesignDeclarations): string | null {
    const uses = styles.map(([name, value]) => ({
        name,
        length: value.length,
        used: [...value.matchAll(/var\(\s*(--[\w-]+)/gi)].map((match) => match[1]).filter((one) => one !== name),
    }));
    const lengths = new Map<string, number>();
    const count = new Set(styles.map(([name]) => name).filter((name) => name.startsWith('--'))).size;
    // Every round goes at least one variable further, so after as many as there are variables all have their full length.
    // What grows even then goes in a circle, once around for every element inside another. Text that only doubles is a
    // million times as long after twenty times around. It stays under 1,250 rounds: "var(--a)" makes each one longer.
    let rounds = count + 1;
    for (let round = 0; round < rounds; round += 1) {
        let total = 0;
        const grown = new Set<string>();
        const writtenOut = new Map<string, number>();
        for (const { name, length, used } of uses) {
            const added = used.reduce((sum, one) => sum + (lengths.get(one) ?? 0), 0);
            if (added > MAX_IN_ONE_STYLE) return name.startsWith('--') ? name : longest(new Map(used.map((one) => [one, lengths.get(one) ?? 0])));
            total += added;
            for (const one of used) writtenOut.set(one, (writtenOut.get(one) ?? 0) + (lengths.get(one) ?? 0));
            if (!name.startsWith('--') || length + added <= (lengths.get(name) ?? 0)) continue;
            lengths.set(name, length + added);
            grown.add(name);
        }
        if (total > MAX_WRITTEN_OUT) return longest(writtenOut);
        if (!grown.size) return null;
        if (round === count) rounds += 20 * grown.size;
    }
    return null;
}
// The grid style that has too many lines once its variables are written out, or null.
function tooManyLines(styles: DesignDeclarations): string | null {
    const variables = new Map<string, string[]>();
    for (const [name, value] of styles) if (name.startsWith('--')) variables.set(name, [...(variables.get(name) ?? []), value]);
    const linesIn = lineCounter(variables);
    const found = styles.find(([property, value]) => !gridFits(property, value, linesIn));
    return found ? `${found[0]}: ${found[1].slice(0, 80)}` : null;
}

export const designPackSchema = z
    .object({
        format: z.literal(DESIGN_FORMAT),
        // Made from everything else in the pack. It ties the styles to their own design (styles.ts).
        id: z.string().regex(/^[0-9a-f]{10}$/),
        name: z.string().min(1).max(80),
        fonts: z.object({ title: z.string().min(1).max(80), body: z.string().min(1).max(80) }).strict(),
        colors: z
            .object({
                text: colorSchema,
                primary: colorSchema,
                secondary: colorSchema,
                buttonBg: colorSchema,
                buttonText: colorSchema,
                page: colorSchema,
            })
            .strict(),
        texts: z.partialRecord(z.enum(DESIGN_SECTIONS), z.record(nameSchema, words)),
        labels: z.record(nameSchema, words),
        pictures: z.record(pictureIdSchema, pictureSchema),
        sections: z
            .unknown()
            // The checks after it call themselves, so they never see such a tree.
            .refine(treeFits, { error: 'Too many elements', abort: true })
            .pipe(z.partialRecord(z.enum(DESIGN_SECTIONS), nodeSchema)),
        rules: z.array(ruleSchema).max(1500),
        movements: z.array(movementSchema).max(300),
        opening: openingSchema(pictureIdSchema).optional(),
    })
    .strict()
    .superRefine((pack, { addIssue }) => {
        const styles = designStyles(pack);
        const name = tooLongVariable(styles);
        if (name) addIssue({ code: 'custom', message: 'Variables too long', path: ['rules', name] });
        // It goes from one variable to the next, so none may be too long.
        const grid = name ? null : tooManyLines(styles);
        if (grid) addIssue({ code: 'custom', message: 'Grid too big', path: ['rules', grid] });
        for (const [part, id] of Object.entries(pack.opening?.pictures ?? {}))
            if (!Object.hasOwn(pack.pictures, id)) addIssue({ code: 'custom', message: 'Picture missing', path: ['opening', 'pictures', part] });
    });
export type DesignPack = z.infer<typeof designPackSchema>;

// design.json, as the designer writes it. A field with a name we don't know is let through.
export const designFileSchema = z.object({
    format: z.literal(DESIGN_FORMAT),
    name: z.string().min(1).max(80),
    eventTypes: z.array(z.string()).min(1),
    // What hosts see before they pick the design: a picture's path, and the colour behind it.
    card: z.object({ picture: z.string(), color: colorSchema }).optional(),
    fonts: designPackSchema.shape.fonts,
    colors: designPackSchema.shape.colors,
    texts: designPackSchema.shape.texts,
    labels: z.record(nameSchema, words).default({}),
    pictures: z.record(z.string(), words),
    opening: openingSchema(z.string()).optional(),
});
export type DesignFile = z.infer<typeof designFileSchema>;
