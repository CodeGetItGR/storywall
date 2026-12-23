import type { PDFDocument, PDFFont, PDFImage, PDFPage } from 'pdf-lib';

import type { PrintDesignDocument } from '@/lib/printDesigns/document';
import { DEFAULT_PRINT_FONT, type FontWeight, glyphGaps } from '@/lib/printDesigns/fonts';
import { chain, ellipseCmds, type Matrix, type PathCmd, rectCmds, translate } from '@/lib/printDesigns/geometry';
import type { FontKey } from '@/lib/printDesigns/keys';
import { orientationMatrix } from '@/lib/printDesigns/photoGeometry';
import { CROP_MARK, CUT_LINE_WIDTH_PT, pageBox, printSize, type PrintSizeSpec, PT_PER_MM, STICKER_SHEET } from '@/lib/printDesigns/printSpecs';
import { type DrawContext, drawItems, type DrawOp } from '@/lib/printDesigns/render/drawList';
import { stickerSheetLayout } from '@/lib/printDesigns/stickerSheet';

export type PdfPhoto = { bytes: Uint8Array; mime: 'image/jpeg' | 'image/png' };
export type PdfAssets = {
    fontBytes: (key: FontKey, weight: FontWeight) => Uint8Array | undefined;
    // The best stored quality, JPEG or PNG (part 3 converts anything else once).
    loadPhoto: (key: string) => Promise<PdfPhoto>;
};
export type PdfProgress = { photo: number; total: number };

type Lib = typeof import('pdf-lib');
type EmbeddedFont = { font: PDFFont; gaps: (text: string) => number[] };

// Design mm (y down, trim origin) to PDF points (y up) on a page of `box`.
function pageMatrix(box: ReturnType<typeof pageBox>): Matrix {
    return [PT_PER_MM, 0, 0, -PT_PER_MM, box.trim.x * PT_PER_MM, (box.height - box.trim.y) * PT_PER_MM];
}

function rgbOf(lib: Lib, hex: string) {
    const n = parseInt(hex.slice(1), 16);
    return lib.rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

function pathOperators(lib: Lib, cmds: readonly PathCmd[]) {
    return cmds.map((c) => {
        if (c.op === 'M') return lib.moveTo(c.x, c.y);
        if (c.op === 'L') return lib.lineTo(c.x, c.y);
        if (c.op === 'C') return lib.appendBezierCurve(c.x1, c.y1, c.x2, c.y2, c.x, c.y);
        return lib.closePath();
    });
}

// A Separation colour space (spot colour) registered on the page as /<resourceName>.
function addSeparation(lib: Lib, pdf: PDFDocument, page: PDFPage, name: string, resourceName: string, cmyk: [number, number, number, number]) {
    const { context } = pdf;
    const fn = context.obj({ FunctionType: 2, Domain: [0, 1], C0: [0, 0, 0, 0], C1: cmyk, N: 1 });
    const separation = context.register(context.obj([lib.PDFName.of('Separation'), lib.PDFName.of(name), lib.PDFName.of('DeviceCMYK'), fn]));
    const resources = page.node.normalizedEntries().Resources;
    const existing = resources.lookupMaybe(lib.PDFName.of('ColorSpace'), lib.PDFDict);
    const spaces = existing ?? context.obj({});
    spaces.set(lib.PDFName.of(resourceName), separation);
    if (!existing) resources.set(lib.PDFName.of('ColorSpace'), spaces);
}

function strokeInSeparation(lib: Lib, page: PDFPage, resourceName: string, widthPt: number, cmds: readonly PathCmd[]) {
    const { PDFOperator, PDFOperatorNames: Ops, PDFName, PDFNumber } = lib;
    page.pushOperators(
        lib.pushGraphicsState(),
        lib.setLineWidth(widthPt),
        PDFOperator.of(Ops.StrokingColorspace, [PDFName.of(resourceName)]),
        PDFOperator.of(Ops.StrokingColorN, [PDFNumber.of(1)]),
        ...pathOperators(lib, cmds),
        lib.stroke(),
        lib.popGraphicsState(),
    );
}

class Embedder {
    private readonly images = new Map<string, PDFImage>();
    private readonly fonts = new Map<string, EmbeddedFont>();
    constructor(
        private readonly pdf: PDFDocument,
        private readonly assets: PdfAssets,
    ) {}

    async photos(keys: readonly string[], onProgress?: (p: PdfProgress) => void) {
        const missing = keys.filter((k) => !this.images.has(k));
        for (const [i, key] of missing.entries()) {
            onProgress?.({ photo: i + 1, total: missing.length });
            const photo = await this.assets.loadPhoto(key);
            this.images.set(key, photo.mime === 'image/png' ? await this.pdf.embedPng(photo.bytes) : await this.pdf.embedJpg(photo.bytes));
        }
    }

    image(key: string): PDFImage | undefined {
        return this.images.get(key);
    }

    async font(key: FontKey, weight: FontWeight): Promise<EmbeddedFont> {
        const id = `${key}:${weight}`;
        const cached = this.fonts.get(id);
        if (cached) return cached;
        const bytes = this.assets.fontBytes(key, weight) ?? this.assets.fontBytes(DEFAULT_PRINT_FONT, weight);
        if (!bytes) throw new Error(`print font missing: ${id}`);
        const font = { font: await this.pdf.embedFont(bytes, { subset: true }), gaps: await glyphGaps(bytes) };
        this.fonts.set(id, font);
        return font;
    }
}

// pdf-lib's own drawText leaves out kerning, so lines would come out wider than they were measured.
function drawTextLine(lib: Lib, page: PDFPage, { font, gaps }: EmbeddedFont, text: string, size: number, color: string) {
    const { PDFArray, PDFHexString, PDFNumber, PDFOperator, PDFOperatorNames: Ops } = lib;
    // Two bytes (four hex digits) per glyph, in the order glyphGaps reads them.
    const glyphs = font.encodeText(text).asString().match(/.{4}/g) ?? [];
    const spacing = gaps(text);
    const run = PDFArray.withContext(page.doc.context);
    let open = '';
    glyphs.forEach((glyph, i) => {
        open += glyph;
        if (!spacing[i] && i < glyphs.length - 1) return;
        run.push(PDFHexString.of(open));
        open = '';
        if (spacing[i]) run.push(PDFNumber.of(-spacing[i]));
    });
    page.pushOperators(
        lib.beginText(),
        lib.setFillingColor(rgbOf(lib, color)),
        lib.setFontAndSize(page.node.newFontDictionary(font.name, font.ref), size),
        PDFOperator.of(Ops.ShowTextAdjusted, [run]),
        lib.endText(),
    );
}

async function drawOps(lib: Lib, page: PDFPage, ops: readonly DrawOp[], base: Matrix, embed: Embedder) {
    const flip: Matrix = [1, 0, 0, -1, 0, 0];
    for (const op of ops) {
        const m = chain(base, op.m);
        page.pushOperators(lib.pushGraphicsState(), lib.concatTransformationMatrix(...m));
        if (op.kind === 'path') {
            // drawSvgPath flips y itself; undo that inside our y-down space.
            page.pushOperators(lib.concatTransformationMatrix(...flip));
            if (op.lineJoin === 'round') page.pushOperators(lib.setLineJoin(lib.LineJoinStyle.Round));
            page.drawSvgPath(op.d, {
                x: 0,
                y: 0,
                scale: 1,
                color: op.fill ? rgbOf(lib, op.fill) : undefined,
                borderColor: op.stroke ? rgbOf(lib, op.stroke) : undefined,
                borderWidth: op.stroke ? op.strokeWidth : 0,
                opacity: op.opacity,
                borderOpacity: op.opacity,
            });
        } else if (op.kind === 'text') {
            const font = await embed.font(op.font, op.weight);
            for (const line of op.lines) {
                page.pushOperators(lib.pushGraphicsState(), lib.concatTransformationMatrix(1, 0, 0, -1, line.x, line.baseline));
                drawTextLine(lib, page, font, line.text, op.emMm, op.color);
                page.pushOperators(lib.popGraphicsState());
            }
        } else {
            const image = embed.image(op.photo);
            if (image) {
                const name = page.node.newXObject('Image', image.ref);
                // The stored image's unit square is y up; flip it to y down, orient it, place it.
                const placed = chain(translate(op.box.x, op.box.y), orientationMatrix(op.orientation, op.box.w, op.box.h), [1, 0, 0, -1, 0, 1]);
                page.pushOperators(
                    ...pathOperators(lib, op.clip),
                    lib.clip(),
                    lib.endPath(),
                    lib.concatTransformationMatrix(...placed),
                    lib.drawObject(name),
                );
            }
        }
        page.pushOperators(lib.popGraphicsState());
    }
}

function cropMarkCmds(box: ReturnType<typeof pageBox>): PathCmd[] {
    const { length, offset } = CROP_MARK;
    const { x, y, w, h } = box.trim;
    const cmds: PathCmd[] = [];
    for (const cx of [x, x + w]) {
        for (const cy of [y, y + h]) {
            const sx = cx === x ? -1 : 1;
            const sy = cy === y ? -1 : 1;
            cmds.push({ op: 'M', x: cx + sx * offset, y: cy }, { op: 'L', x: cx + sx * (offset + length), y: cy });
            cmds.push({ op: 'M', x: cx, y: cy + sy * offset }, { op: 'L', x: cx, y: cy + sy * (offset + length) });
        }
    }
    return cmds;
}

// Page mm (y down, page origin) to PDF points.
function toPoints(cmds: readonly PathCmd[], pageHeightMm: number): PathCmd[] {
    const p = (x: number, y: number) => ({ x: x * PT_PER_MM, y: (pageHeightMm - y) * PT_PER_MM });
    return cmds.map((c) => {
        if (c.op === 'Z') return c;
        if (c.op === 'C') {
            const a = p(c.x1, c.y1);
            const b = p(c.x2, c.y2);
            const e = p(c.x, c.y);
            return { op: 'C', x1: a.x, y1: a.y, x2: b.x, y2: b.y, x: e.x, y: e.y };
        }
        return { op: c.op, ...p(c.x, c.y) };
    });
}

function photoKeysOf(ops: readonly DrawOp[]): string[] {
    return [...new Set(ops.flatMap((op) => (op.kind === 'image' ? [op.photo] : [])))];
}

async function singlePage(
    lib: Lib,
    pdf: PDFDocument,
    doc: PrintDesignDocument,
    spec: PrintSizeSpec,
    ctx: DrawContext,
    embed: Embedder,
    onProgress?: (p: PdfProgress) => void,
) {
    const ops = drawItems(doc, { ...ctx, placeholders: false });
    await embed.photos(photoKeysOf(ops), onProgress);
    const box = pageBox(spec);
    const page = pdf.addPage([box.width * PT_PER_MM, box.height * PT_PER_MM]);
    // The finished size and the bleed, for the print shop's software.
    const { x, y, w, h } = box.trim;
    const bleed = { x: x - spec.bleed, y: y - spec.bleed, w: w + 2 * spec.bleed, h: h + 2 * spec.bleed };
    page.setTrimBox(x * PT_PER_MM, y * PT_PER_MM, w * PT_PER_MM, h * PT_PER_MM);
    page.setBleedBox(bleed.x * PT_PER_MM, bleed.y * PT_PER_MM, bleed.w * PT_PER_MM, bleed.h * PT_PER_MM);
    // Nothing prints past the bleed, so a photo dragged off a poster never covers the crop marks.
    page.pushOperators(lib.pushGraphicsState(), ...pathOperators(lib, toPoints(rectCmds(bleed), box.height)), lib.clip(), lib.endPath());
    await drawOps(lib, page, ops, pageMatrix(box), embed);
    page.pushOperators(lib.popGraphicsState());
    if (spec.marks === 'crop') {
        addSeparation(lib, pdf, page, 'All', 'RegCS', [1, 1, 1, 1]);
        strokeInSeparation(lib, page, 'RegCS', CROP_MARK.lineWidthPt, toPoints(cropMarkCmds(box), box.height));
    }
}

async function stickerSheet(
    lib: Lib,
    pdf: PDFDocument,
    doc: PrintDesignDocument,
    spec: PrintSizeSpec,
    ctx: DrawContext,
    assets: PdfAssets,
    onProgress?: (p: PdfProgress) => void,
) {
    const sheet = stickerSheetLayout(doc);
    const box = pageBox(spec);
    // Each distinct sticker is drawn once, on its own page of a second document, then placed as a form
    // XObject in every cell that shows it (spec §7.3).
    const drawings = await lib.PDFDocument.create();
    drawings.registerFontkit((await import('@pdf-lib/fontkit')).default);
    const embed = new Embedder(drawings, assets);
    const opsPerCopy = Array.from({ length: sheet.copies }, (_, copy) => drawItems(doc, { ...ctx, eachIndex: copy, placeholders: false }));
    await embed.photos([...new Set(opsPerCopy.flatMap(photoKeysOf))], onProgress);
    for (const ops of opsPerCopy) {
        const page = drawings.addPage([box.width * PT_PER_MM, box.height * PT_PER_MM]);
        await drawOps(lib, page, ops, pageMatrix(box), embed);
    }
    // pdf-lib writes fonts on save or flush. Without this the placed stickers point at fonts that never
    // reach the file (found in the KAN-311 spike).
    await drawings.flush();
    const embedded = await pdf.embedPages(drawings.getPages());
    const page = pdf.addPage([STICKER_SHEET.width * PT_PER_MM, STICKER_SHEET.height * PT_PER_MM]);
    for (const cell of sheet.cells) {
        page.drawPage(embedded[cell.copy], {
            x: cell.x * PT_PER_MM,
            y: (STICKER_SHEET.height - cell.y - sheet.cell) * PT_PER_MM,
            width: sheet.cell * PT_PER_MM,
            height: sheet.cell * PT_PER_MM,
        });
    }
    addSeparation(lib, pdf, page, 'CutContour', 'CutCS', [0, 1, 0, 0]);
    const cut = sheet.cells.flatMap((cell) => cutCmds(spec, cell.x + spec.bleed, cell.y + spec.bleed));
    strokeInSeparation(lib, page, 'CutCS', CUT_LINE_WIDTH_PT, toPoints(cut, STICKER_SHEET.height));
}

// The trim outline of one sticker at (x, y) on the sheet, in sheet mm.
export function cutCmds(spec: PrintSizeSpec, x: number, y: number): PathCmd[] {
    const r = { x, y, w: spec.width, h: spec.height };
    return spec.shape === 'round' ? ellipseCmds(r) : rectCmds(r);
}

export async function buildPrintPdf(
    doc: PrintDesignDocument,
    ctx: DrawContext,
    assets: PdfAssets,
    onProgress?: (p: PdfProgress) => void,
): Promise<Uint8Array> {
    const lib = await import('pdf-lib');
    const fontkit = (await import('@pdf-lib/fontkit')).default;
    const pdf = await lib.PDFDocument.create();
    pdf.registerFontkit(fontkit);
    pdf.setProducer('Storywall');
    const spec = printSize(doc.size);
    if (spec.product === 'stickers') await stickerSheet(lib, pdf, doc, spec, ctx, assets, onProgress);
    else await singlePage(lib, pdf, doc, spec, ctx, new Embedder(pdf, assets), onProgress);
    await pdf.flush();
    tagSubsetFonts(lib, pdf);
    return pdf.save();
}

// pdf-lib names a subset font "NotoSans-Bold-8450". ISO 32000-1 §9.6.4 wants a six-letter tag,
// "ABCDEF+NotoSans-Bold-8450", and print-shop preflight reads it to tell a subset from a full font.
// Runs after flush, when every font is written; save() leaves written fonts alone.
function tagSubsetFonts(lib: Lib, pdf: PDFDocument) {
    const tags = new Map<string, string>();
    for (const [, obj] of pdf.context.enumerateIndirectObjects()) {
        if (!(obj instanceof lib.PDFDict)) continue;
        for (const key of ['BaseFont', 'FontName']) {
            const name = obj.get(lib.PDFName.of(key));
            if (!(name instanceof lib.PDFName)) continue;
            const old = name.asString().slice(1);
            if (/^[A-Z]{6}\+/.test(old)) continue;
            if (!tags.has(old)) {
                const n = tags.size;
                tags.set(old, Array.from({ length: 6 }, (_, i) => String.fromCharCode(65 + ((n + i * 7) % 26))).join(''));
            }
            obj.set(lib.PDFName.of(key), lib.PDFName.of(`${tags.get(old)}+${old}`));
        }
    }
}

// For the download summary: how many stickers the sheet holds.
export function stickerCount(doc: PrintDesignDocument): number {
    return stickerSheetLayout(doc).cells.length;
}
