import { z } from 'zod';

import { DESIGN_MARKS, DESIGN_SECTIONS, HTML_TAGS } from '@/lib/designs/contract';

// A compiled design: what the page draws. It holds no HTML, no script and no address, only allowed elements, styles
// split into rules, and picture numbers (docs/superpowers/specs/2026-12-26-invitation-design-packs-design.md).

export const DESIGN_FORMAT = 1;

const words = z.object({ el: z.string().min(1).max(500), en: z.string().min(1).max(500) }).strict();
export type DesignWords = z.infer<typeof words>;

const nameSchema = z.string().regex(/^[a-zA-Z][\w-]{0,60}$/);
const pictureIdSchema = z.string().regex(/^p-[0-9a-f]{20}$/);
const colorSchema = z.string().regex(/^#[0-9a-f]{6}$/i);
const classSchema = z.string().regex(/^dz-[\w-]{1,80}$/);

// No character that could end a rule or the style element, and no address. A picture is always var(--p1).
const cssValueSchema = z
    .string()
    .max(4000)
    .regex(/^[^<>{};@\\]*$/)
    .refine((value) => !/url\(|image-set|expression\(/i.test(value), 'Address in a style');
const cssPropertySchema = z.string().regex(/^(--[\w-]{1,60}|-?[a-z][a-z-]{1,60})$/);
// Property and value, in the order they were written: a later one wins.
export const declarationSchema = z.tuple([cssPropertySchema, cssValueSchema]);
const declarationsSchema = z.array(declarationSchema).max(200);
export type DesignDeclarations = z.infer<typeof declarationsSchema>;

// Selectors are parted by ", " and nothing else in them is. Each names something only a design has, so none can reach
// the rest of the app.
export const selectorSchema = z
    .string()
    .max(1000)
    .regex(/^[^<{};@\\/]*$/)
    .refine((all) => all.split(', ').every((one) => /[.#]dz[-)]/.test(one)), 'Selector outside the design');
const widthSchema = z
    .string()
    .max(120)
    .regex(/^[\w\s().:<>=-]*$/);

const ruleSchema = z
    .object({
        selector: selectorSchema,
        style: declarationsSchema,
        // Only while the page is this wide, only with a mouse, only with movement off.
        width: widthSchema.optional(),
        hover: z.literal(true).optional(),
        still: z.literal(true).optional(),
    })
    .strict();
export type DesignRule = z.infer<typeof ruleSchema>;

const movementSchema = z
    .object({
        name: classSchema,
        steps: z.array(z.object({ at: z.string().regex(/^[\d.%, a-z]{1,200}$/), style: declarationsSchema }).strict()).max(100),
    })
    .strict();
export type DesignMovement = z.infer<typeof movementSchema>;

export type DesignNode = {
    tag: (typeof HTML_TAGS)[number];
    classes?: string[];
    id?: string;
    style?: DesignDeclarations;
    marks?: Partial<Record<(typeof DESIGN_MARKS)[number], string>>;
    // An <img>'s picture.
    picture?: string;
    children?: DesignNode[];
};

const nodeSchema: z.ZodType<DesignNode> = z.lazy(() =>
    z
        .object({
            tag: z.enum(HTML_TAGS),
            classes: z.array(classSchema).max(30).optional(),
            id: classSchema.optional(),
            style: declarationsSchema.optional(),
            marks: z.partialRecord(z.enum(DESIGN_MARKS), z.union([z.literal(''), nameSchema])).optional(),
            picture: pictureIdSchema.optional(),
            children: z.array(nodeSchema).max(500).optional(),
        })
        .strict(),
);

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

export const designPackSchema = z
    .object({
        format: z.literal(DESIGN_FORMAT),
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
        sections: z.partialRecord(z.enum(DESIGN_SECTIONS), nodeSchema),
        rules: z.array(ruleSchema).max(1500),
        movements: z.array(movementSchema).max(300),
    })
    .strict();
export type DesignPack = z.infer<typeof designPackSchema>;

// design.json, as the designer writes it. Names of fields the proof doesn't read yet are let through.
export const designFileSchema = z.object({
    format: z.literal(DESIGN_FORMAT),
    name: z.string().min(1).max(80),
    fonts: designPackSchema.shape.fonts,
    colors: designPackSchema.shape.colors,
    texts: designPackSchema.shape.texts,
    labels: z.record(nameSchema, words).default({}),
    pictures: z.record(z.string(), words),
});
export type DesignFile = z.infer<typeof designFileSchema>;
