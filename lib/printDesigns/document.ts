import { z } from 'zod';

import { idSchema, imageRefSchema } from '@/lib/invitation/primitives';
import {
    COLOR_ROLES,
    DECORATION_KINDS,
    FONT_KEYS,
    PALETTE_KEYS,
    PHOTO_FRAMES,
    PRINT_LOOKS,
    PRINT_PRODUCTS,
    STICKER_VARIANTS,
} from '@/lib/printDesigns/keys';
import { PRINT_SIZE_KEYS, printSize } from '@/lib/printDesigns/printSpecs';

// The saved design (spec §6). The backend checks it with the JSON Schema exported from this file;
// the cross-field rules in superRefine are checked again in the backend's code.

export const MAX_PRINT_GRADUATES = 10;
export const MAX_PRINT_ITEMS = 200;
export const MAX_GRADUATE_TEXT = { name: 120, degree: 160, university: 160 } as const;

const colorRoleSchema = z.enum(COLOR_ROLES);

export const photoSourceSchema = z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('print'), printPhotoId: z.uuid() }),
    z.object({ kind: z.literal('media'), mediaId: idSchema }),
    z.object({ kind: z.literal('invitation'), ref: imageRefSchema }),
]);

export const graduateBindingSchema = z.object({
    bind: z.literal('graduate'),
    slot: z.union([
        z
            .number()
            .int()
            .min(0)
            .max(MAX_PRINT_GRADUATES - 1),
        z.literal('each'),
    ]),
    // Set once the design is edited by hand: the binding then follows this graduate (spec §6.1).
    graduateId: idSchema.optional(),
    field: z.enum(['name', 'degree', 'university', 'photo', 'year']),
});

const titleBindingSchema = z.object({ bind: z.literal('title') });

// Room for a template id plus a graduate's (reflow adds the graduate's id to a new group).
const boxFields = {
    id: z.string().min(1).max(120),
    x: z.number().finite(),
    y: z.number().finite(),
    w: z.number().positive().finite(),
    h: z.number().positive().finite(),
    rotation: z.number().min(-360).max(360),
    hidden: z.boolean().optional(),
    locked: z.boolean().optional(),
};

const photoItemSchema = z.object({
    ...boxFields,
    type: z.literal('photo'),
    frame: z.enum(PHOTO_FRAMES),
    source: z.union([photoSourceSchema, graduateBindingSchema]).nullable(),
    crop: z.object({ zoom: z.number().min(1).max(4), cx: z.number().min(0).max(1), cy: z.number().min(0).max(1) }),
});

const textItemSchema = z.object({
    ...boxFields,
    type: z.literal('text'),
    content: z.union([z.string().max(500), graduateBindingSchema, titleBindingSchema]),
    font: z.enum(FONT_KEYS),
    size: z.number().positive().max(500),
    color: colorRoleSchema,
    align: z.enum(['left', 'center', 'right']),
    weight: z.enum(['regular', 'bold']),
});

const decorationItemSchema = z.object({ ...boxFields, type: z.literal('decoration'), kind: z.enum(DECORATION_KINDS), color: colorRoleSchema });

const shapeItemSchema = z.object({
    ...boxFields,
    type: z.literal('shape'),
    shape: z.enum(['rect', 'circle', 'line']),
    fill: colorRoleSchema.nullable(),
    stroke: colorRoleSchema.nullable(),
    strokeWidth: z.number().min(0).max(100),
    radius: z.number().min(0).optional(),
    opacity: z.number().min(0).max(1).optional(),
});

export const printItemSchema = z.discriminatedUnion('type', [photoItemSchema, textItemSchema, decorationItemSchema, shapeItemSchema]);

export const printGraduateSchema = z.object({
    id: idSchema,
    ticked: z.boolean(),
    name: z.string().max(MAX_GRADUATE_TEXT.name),
    degree: z.string().max(MAX_GRADUATE_TEXT.degree),
    university: z.string().max(MAX_GRADUATE_TEXT.university),
    photo: photoSourceSchema.optional(),
});

export const printDesignDocumentSchema = z
    .object({
        version: z.literal(1),
        product: z.enum(PRINT_PRODUCTS),
        size: z.enum(PRINT_SIZE_KEYS),
        look: z.enum(PRINT_LOOKS),
        variant: z.enum(STICKER_VARIANTS).optional(),
        palette: z.enum(PALETTE_KEYS),
        edited: z.boolean(),
        graduates: z.array(printGraduateSchema).max(MAX_PRINT_GRADUATES),
        items: z.array(printItemSchema).max(MAX_PRINT_ITEMS),
    })
    .superRefine((doc, ctx) => {
        if (printSize(doc.size).product !== doc.product) ctx.addIssue({ code: 'custom', path: ['size'], message: 'size does not match product' });
        if (doc.variant && doc.product !== 'stickers') ctx.addIssue({ code: 'custom', path: ['variant'], message: 'variant is for stickers only' });
        const ids = new Set<string>();
        doc.items.forEach((item, i) => {
            if (ids.has(item.id)) ctx.addIssue({ code: 'custom', path: ['items', i, 'id'], message: 'duplicate id' });
            ids.add(item.id);
        });
    });

export type PrintDesignDocument = z.infer<typeof printDesignDocumentSchema>;
export type PrintItem = z.infer<typeof printItemSchema>;
export type PrintGraduate = z.infer<typeof printGraduateSchema>;
export type PhotoSource = z.infer<typeof photoSourceSchema>;
export type GraduateBinding = z.infer<typeof graduateBindingSchema>;
export type PhotoItem = Extract<PrintItem, { type: 'photo' }>;
export type TextItem = Extract<PrintItem, { type: 'text' }>;
export type DecorationItem = Extract<PrintItem, { type: 'decoration' }>;
export type ShapeItem = Extract<PrintItem, { type: 'shape' }>;
