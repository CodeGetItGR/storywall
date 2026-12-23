import { isItemUnused, photoKey, type ResolveContext, resolvePhoto, resolveText } from '@/lib/printDesigns/bindings';
import { DECORATIONS, resolvePaint } from '@/lib/printDesigns/decorations';
import type { DecorationItem, PhotoItem, PrintDesignDocument, PrintItem, ShapeItem, TextItem } from '@/lib/printDesigns/document';
import { DEFAULT_PRINT_FONT, type FontMetrics, type FontWeight } from '@/lib/printDesigns/fonts';
import {
    chain,
    ellipseCmds,
    itemMatrix,
    type Matrix,
    type PathCmd,
    rectCmds,
    rotateAround,
    roundedRectCmds,
    scale,
    toSvgPath,
    translate,
} from '@/lib/printDesigns/geometry';
import type { FontKey } from '@/lib/printDesigns/keys';
import { layoutText, type TextLine } from '@/lib/printDesigns/layoutText';
import type { Palette } from '@/lib/printDesigns/palettes';
import { cropPlacement, frameRadius, frameWindow, type PhotoInfo, uprightSize } from '@/lib/printDesigns/photoGeometry';
import type { Rect } from '@/lib/printDesigns/printSpecs';

// The flat list both renderers draw (spec §7.1). Every op is in its own local mm; `m` maps it to
// design mm (trim top-left origin, y down).
export type PathOp = {
    kind: 'path';
    itemId: string;
    m: Matrix;
    d: string;
    fill: string | null;
    stroke: string | null;
    strokeWidth: number;
    opacity: number;
    lineJoin?: 'round';
};
export type TextOp = { kind: 'text'; itemId: string; m: Matrix; font: FontKey; weight: FontWeight; emMm: number; color: string; lines: TextLine[] };
export type ImageOp = { kind: 'image'; itemId: string; m: Matrix; clip: PathCmd[]; photo: string; box: Rect; orientation: number };
export type DrawOp = PathOp | TextOp | ImageOp;

export type DrawContext = {
    palette: Palette;
    fonts: Partial<Record<FontKey, Record<FontWeight, FontMetrics>>>;
    // By photoKey: the best stored file's pixel size and orientation.
    photos: Readonly<Record<string, PhotoInfo>>;
    resolve: ResolveContext;
    // Which sticker copy is being drawn (slot 'each').
    eachIndex?: number;
    // The editor shows empty photo frames; the PDF never does.
    placeholders?: boolean;
};

function frameClip(item: PhotoItem): PathCmd[] {
    const window = frameWindow(item.frame, item);
    if (item.frame === 'circle') return ellipseCmds(window);
    if (item.frame === 'rounded') return roundedRectCmds(window, frameRadius(item.frame, item));
    return rectCmds(window);
}

function photoOps(doc: PrintDesignDocument, item: PhotoItem, ctx: DrawContext): DrawOp[] {
    const m = itemMatrix(item);
    const ops: DrawOp[] = [];
    if (item.frame === 'polaroid') {
        ops.push({
            kind: 'path',
            itemId: item.id,
            m,
            d: toSvgPath(rectCmds({ x: 0, y: 0, w: item.w, h: item.h })),
            fill: '#ffffff',
            stroke: null,
            strokeWidth: 0,
            opacity: 1,
        });
    }
    const source = resolvePhoto(doc, item.source, ctx.eachIndex);
    const key = source ? photoKey(source) : null;
    const info = key ? ctx.photos[key] : undefined;
    const clip = frameClip(item);
    if (key && info) {
        const box = cropPlacement(frameWindow(item.frame, item), uprightSize(info), item.crop);
        ops.push({ kind: 'image', itemId: item.id, m, clip, photo: key, box, orientation: info.orientation });
    } else if (ctx.placeholders) {
        ops.push({ kind: 'path', itemId: item.id, m, d: toSvgPath(clip), fill: ctx.palette.soft, stroke: null, strokeWidth: 0, opacity: 1 });
    }
    return ops;
}

// Names typed on Apple devices can hold a letter and its accent as two characters; pdf-lib would misplace the accent.
function textOps(doc: PrintDesignDocument, item: TextItem, ctx: DrawContext): DrawOp[] {
    const value = resolveText(doc, item.content, ctx.resolve, ctx.eachIndex)?.normalize('NFC');
    if (!value) return [];
    const font = ctx.fonts[item.font] ? item.font : DEFAULT_PRINT_FONT;
    const metrics = ctx.fonts[font]?.[item.weight];
    if (!metrics) return [];
    const layout = layoutText(value, metrics, item, item.size, item.align);
    return [
        {
            kind: 'text',
            itemId: item.id,
            m: itemMatrix(item),
            font,
            weight: item.weight,
            emMm: layout.emMm,
            color: ctx.palette[item.color],
            lines: layout.lines,
        },
    ];
}

function shapeOps(item: ShapeItem, ctx: DrawContext): DrawOp[] {
    const local = { x: 0, y: 0, w: item.w, h: item.h };
    const d =
        item.shape === 'circle'
            ? toSvgPath(ellipseCmds(local))
            : item.shape === 'line'
              ? `M0 ${item.h / 2}L${item.w} ${item.h / 2}`
              : toSvgPath(item.radius ? roundedRectCmds(local, item.radius) : rectCmds(local));
    const fill = item.shape === 'line' || !item.fill ? null : ctx.palette[item.fill];
    const stroke = item.stroke ? ctx.palette[item.stroke] : null;
    return [{ kind: 'path', itemId: item.id, m: itemMatrix(item), d, fill, stroke, strokeWidth: item.strokeWidth, opacity: item.opacity ?? 1 }];
}

function decorationOps(item: DecorationItem, ctx: DrawContext): DrawOp[] {
    const { viewBox, paths } = DECORATIONS[item.kind];
    const k = Math.min(item.w / viewBox.w, item.h / viewBox.h);
    const base = chain(itemMatrix(item), translate((item.w - viewBox.w * k) / 2, (item.h - viewBox.h * k) / 2), scale(k));
    const main = ctx.palette[item.color];
    return paths.flatMap((path): DrawOp[] => {
        const m = path.rotate ? chain(base, rotateAround(...path.rotate)) : base;
        const fill = resolvePaint(path.fill, ctx.palette, main);
        const stroke = resolvePaint(path.stroke, ctx.palette, main);
        const own: DrawOp = {
            kind: 'path',
            itemId: item.id,
            m,
            d: path.d,
            fill,
            stroke,
            strokeWidth: path.strokeWidth ?? 0,
            opacity: path.opacity ?? 1,
        };
        if (!path.outline) return [own];
        return [
            { kind: 'path', itemId: item.id, m, d: path.d, fill: null, stroke: '#ffffff', strokeWidth: path.outline, opacity: 1, lineJoin: 'round' },
            own,
        ];
    });
}

export function drawItem(doc: PrintDesignDocument, item: PrintItem, ctx: DrawContext): DrawOp[] {
    if (item.hidden || isItemUnused(doc, item, ctx.eachIndex)) return [];
    if (item.type === 'photo') return photoOps(doc, item, ctx);
    if (item.type === 'text') return textOps(doc, item, ctx);
    if (item.type === 'shape') return shapeOps(item, ctx);
    return decorationOps(item, ctx);
}

export function drawItems(doc: PrintDesignDocument, ctx: DrawContext): DrawOp[] {
    return doc.items.flatMap((item) => drawItem(doc, item, ctx));
}
