// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { decodePDFRawStream, PDFArray, PDFDict, PDFDocument, PDFName, type PDFPage, PDFRawStream } from 'pdf-lib';
import sharp from 'sharp';
import { beforeAll, describe, expect, it } from 'vitest';

import { SAMPLE_CONTEXT, SAMPLE_GRADUATES } from '@/lib/printDesigns/__fixtures__/sampleDesign';
import type { PrintDesignDocument } from '@/lib/printDesigns/document';
import { fontFile, metricsFromBytes } from '@/lib/printDesigns/fonts';
import { FIXED_PALETTES } from '@/lib/printDesigns/palettes';
import { buildPrintPdf, type PdfAssets } from '@/lib/printDesigns/printPdf';
import { printSize, PT_PER_MM } from '@/lib/printDesigns/printSpecs';
import type { DrawContext } from '@/lib/printDesigns/render/drawList';
import { buildTemplate } from '@/lib/printDesigns/templates';

const fontBytes = (url: string) => new Uint8Array(readFileSync(join(process.cwd(), 'public', url)));
let jpeg: Uint8Array;
let ctx: DrawContext;
let assets: PdfAssets;

beforeAll(async () => {
    jpeg = new Uint8Array(
        await sharp({ create: { width: 64, height: 48, channels: 3, background: '#cc3344' } })
            .jpeg()
            .toBuffer(),
    );
    const fonts: DrawContext['fonts'] = {};
    for (const key of ['noto-sans', 'noto-serif', 'gfs-didot', 'comfortaa'] as const) {
        fonts[key] = {
            regular: await metricsFromBytes(fontBytes(fontFile(key, 'regular'))),
            bold: await metricsFromBytes(fontBytes(fontFile(key, 'bold'))),
        };
    }
    const photos = Object.fromEntries(['m1', 'm2', 'm4', 'm5', 'm6'].map((id) => [`media:${id}`, { width: 64, height: 48, orientation: 1 }]));
    ctx = { palette: FIXED_PALETTES.navy, fonts, photos, resolve: SAMPLE_CONTEXT };
    assets = { fontBytes: (key, weight) => fontBytes(fontFile(key, weight)), loadPhoto: async () => ({ bytes: jpeg, mime: 'image/jpeg' }) };
});

const docFor = (
    size: PrintDesignDocument['size'],
    look: PrintDesignDocument['look'] = 'cap',
    variant?: 'photo' | 'decoration',
): PrintDesignDocument => {
    const spec = printSize(size);
    const ticked = SAMPLE_GRADUATES.filter((g) => g.ticked).length;
    return {
        version: 1,
        product: spec.product,
        size,
        look,
        ...(variant ? { variant } : {}),
        palette: 'navy',
        edited: false,
        graduates: SAMPLE_GRADUATES,
        items: buildTemplate({ look, spec, variant, ticked }),
    };
};

const images = (pdf: PDFDocument) =>
    pdf.context
        .enumerateIndirectObjects()
        .filter(([, obj]) => obj instanceof PDFRawStream && obj.dict.get(PDFName.of('Subtype')) === PDFName.of('Image'));

function pageText(page: PDFPage): string {
    const contents = page.node.Contents();
    const streams = contents instanceof PDFArray ? contents.asArray().map((ref) => page.doc.context.lookup(ref)) : [contents];
    return streams.map((s) => (s instanceof PDFRawStream ? new TextDecoder('latin1').decode(decodePDFRawStream(s).decode()) : '')).join('\n');
}

describe('buildPrintPdf', () => {
    it('makes a banner page of trim plus bleed', async () => {
        const pdf = await PDFDocument.load(await buildPrintPdf(docFor('banner-200x100'), ctx, assets));
        const { width, height } = pdf.getPage(0).getSize();
        expect(width).toBeCloseTo(2040 * PT_PER_MM, 1);
        expect(height).toBeCloseTo(1040 * PT_PER_MM, 1);
    });

    it('embeds each distinct photo once, byte for byte', async () => {
        const progress: number[] = [];
        const bytes = await buildPrintPdf(docFor('banner-200x100'), ctx, assets, (p) => progress.push(p.photo));
        const found = images(await PDFDocument.load(bytes));
        // Five ticked graduates with five different media ids, all served the same test JPEG.
        expect(found).toHaveLength(5);
        expect(progress).toEqual([1, 2, 3, 4, 5]);
        const [, stream] = found[0] as [unknown, PDFRawStream];
        expect(Buffer.from(stream.contents).equals(Buffer.from(jpeg))).toBe(true);
    });

    it('embeds the fonts it uses as subsets', async () => {
        const pdf = await PDFDocument.load(await buildPrintPdf(docFor('poster-a3'), ctx, assets));
        const fontNames = pdf.context
            .enumerateIndirectObjects()
            .map(([, obj]) => (obj instanceof PDFDict ? obj.get(PDFName.of('BaseFont')) : undefined))
            .filter(Boolean)
            .map(String);
        expect(fontNames.length).toBeGreaterThan(0);
        expect(fontNames.every((n) => /^\/[A-Z]{6}\+/.test(n))).toBe(true);
    });

    it('adds crop marks on posters only', async () => {
        const poster = await PDFDocument.load(await buildPrintPdf(docFor('poster-a3'), ctx, assets));
        expect(poster.getPage(0).getSize().width).toBeCloseTo(323 * PT_PER_MM, 1);
        const banner = await PDFDocument.load(await buildPrintPdf(docFor('banner-200x100'), ctx, assets));
        const separations = (pdf: PDFDocument) =>
            pdf.context
                .enumerateIndirectObjects()
                .filter(([, o]) => o instanceof PDFArray && String(o.get(0)) === '/Separation')
                .map(([, o]) => String((o as PDFArray).get(1)));
        expect(separations(poster)).toContain('/All');
        expect(separations(banner)).not.toContain('/All');
    });

    it('marks the finished size and the bleed, and clips everything to the bleed', async () => {
        const page = (await PDFDocument.load(await buildPrintPdf(docFor('poster-a3'), ctx, assets))).getPage(0);
        expect(page.getTrimBox().width).toBeCloseTo(297 * PT_PER_MM, 1);
        expect(page.getTrimBox().x).toBeCloseTo(13 * PT_PER_MM, 1);
        expect(page.getBleedBox().height).toBeCloseTo(426 * PT_PER_MM, 1);
        const text = pageText(page);
        expect(text.indexOf('W\nn')).toBeGreaterThan(-1);
        expect(text.indexOf('W\nn')).toBeLessThan(text.indexOf(' Do'));
    });

    it('writes the kerning the lines were measured with', async () => {
        const doc = docFor('poster-a3', 'blank');
        doc.items.push({
            id: 't',
            type: 'text',
            x: 20,
            y: 20,
            w: 200,
            h: 40,
            rotation: 0,
            content: 'Τάσος',
            font: 'noto-sans',
            size: 10,
            color: 'ink',
            align: 'left',
            weight: 'bold',
        });
        const page = (await PDFDocument.load(await buildPrintPdf(doc, ctx, assets))).getPage(0);
        expect(pageText(page)).toMatch(/\[ ?<[0-9A-F]{4}> \d+ <[0-9A-F]+>.*\] TJ/);
    });

    it('lays a sticker sheet on A4 with a CutContour cut line per cell', async () => {
        const bytes = await buildPrintPdf(docFor('sticker-round-40', 'plain', 'photo'), ctx, assets);
        const pdf = await PDFDocument.load(bytes);
        const { width, height } = pdf.getPage(0).getSize();
        expect(width).toBeCloseTo(210 * PT_PER_MM, 1);
        expect(height).toBeCloseTo(297 * PT_PER_MM, 1);
        const separations = pdf.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFArray && String(o.get(0)) === '/Separation');
        expect(separations.map(([, o]) => String((o as PDFArray).get(1)))).toContain('/CutContour');
        expect(pdf.getPageCount()).toBe(1);
        expect(images(pdf).length).toBe(5);
        // The stickers' fonts come from the second document: they must be written, not left as dangling refs (KAN-311).
        const fontFiles = pdf.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFDict && o.has(PDFName.of('FontFile2')));
        expect(fontFiles.length).toBeGreaterThan(0);

        // One cut outline per cell: each circle starts with a moveto after the CutCS colour is set.
        const text = pageText(pdf.getPage(0));
        const cutBlock = text.slice(text.indexOf('/CutCS CS'));
        expect(cutBlock.match(/ m\n/g)).toHaveLength(24);
    });
});
