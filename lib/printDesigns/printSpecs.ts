import type { PrintProduct } from '@/lib/printDesigns/keys';

// Every print number lives here, so the print shop's feedback is a one-file change (spec §3).
// Lengths are millimetres. Design coordinates start at the trim box's top-left corner.

export type PrintShape = 'wide2' | 'wide3' | 'rollup' | 'poster' | 'round' | 'square';
export type PrintMarks = 'none' | 'crop' | 'cut';
export type Rect = { x: number; y: number; w: number; h: number };

export const PRINT_SIZE_KEYS = [
    'banner-200x100',
    'banner-150x50',
    'rollup-85x200',
    'poster-50x70',
    'poster-a2',
    'poster-a3',
    'sticker-round-40',
    'sticker-round-60',
    'sticker-square-50',
] as const;
export type PrintSizeKey = (typeof PRINT_SIZE_KEYS)[number];

export type PrintSizeSpec = {
    key: PrintSizeKey;
    product: PrintProduct;
    shape: PrintShape;
    width: number;
    height: number;
    bleed: number;
    safe: number;
    // The roll-up's bottom part that the stand's base hides.
    foot: number;
    marks: PrintMarks;
    // The effective dpi under which a photo gets the low-resolution warning.
    minDpi: number;
};

const BANNER = { bleed: 20, safe: 30, foot: 0, marks: 'none', minDpi: 60 } as const;
const POSTER = { bleed: 3, safe: 3, foot: 0, marks: 'crop', minDpi: 120 } as const;
const STICKER = { bleed: 3, safe: 3, foot: 0, marks: 'cut', minDpi: 150 } as const;

export const PRINT_SIZES: Record<PrintSizeKey, PrintSizeSpec> = {
    'banner-200x100': { key: 'banner-200x100', product: 'banner', shape: 'wide2', width: 2000, height: 1000, ...BANNER },
    'banner-150x50': { key: 'banner-150x50', product: 'banner', shape: 'wide3', width: 1500, height: 500, ...BANNER },
    'rollup-85x200': { key: 'rollup-85x200', product: 'rollup', shape: 'rollup', width: 850, height: 2000, ...BANNER, foot: 100 },
    'poster-50x70': { key: 'poster-50x70', product: 'poster', shape: 'poster', width: 500, height: 700, ...POSTER },
    'poster-a2': { key: 'poster-a2', product: 'poster', shape: 'poster', width: 420, height: 594, ...POSTER },
    'poster-a3': { key: 'poster-a3', product: 'poster', shape: 'poster', width: 297, height: 420, ...POSTER },
    'sticker-round-40': { key: 'sticker-round-40', product: 'stickers', shape: 'round', width: 40, height: 40, ...STICKER },
    'sticker-round-60': { key: 'sticker-round-60', product: 'stickers', shape: 'round', width: 60, height: 60, ...STICKER },
    'sticker-square-50': { key: 'sticker-square-50', product: 'stickers', shape: 'square', width: 50, height: 50, ...STICKER },
};

// Crop marks: 5 mm long, starting 3 mm off the trim, inside a 10 mm slug.
export const CROP_MARK = { length: 5, offset: 3, slug: 10, lineWidthPt: 0.25 } as const;
export const CUT_LINE_WIDTH_PT = 0.25;
export const STICKER_SHEET = { width: 210, height: 297, margin: 5 } as const;
export const PT_PER_MM = 72 / 25.4;

export function printSize(key: PrintSizeKey): PrintSizeSpec {
    return PRINT_SIZES[key];
}

export function sizesForProduct(product: PrintProduct): PrintSizeSpec[] {
    return PRINT_SIZE_KEYS.map(printSize).filter((spec) => spec.product === product);
}

export function sizesForShape(shape: PrintShape): PrintSizeSpec[] {
    return PRINT_SIZE_KEYS.map(printSize).filter((spec) => spec.shape === shape);
}

// The PDF page around the trim.
export function pageBox(spec: PrintSizeSpec): { width: number; height: number; trim: Rect } {
    const edge = spec.bleed + (spec.marks === 'crop' ? CROP_MARK.slug : 0);
    return { width: spec.width + 2 * edge, height: spec.height + 2 * edge, trim: { x: edge, y: edge, w: spec.width, h: spec.height } };
}

export function trimRect(spec: PrintSizeSpec): Rect {
    return { x: 0, y: 0, w: spec.width, h: spec.height };
}

export function bleedRect(spec: PrintSizeSpec): Rect {
    return { x: -spec.bleed, y: -spec.bleed, w: spec.width + 2 * spec.bleed, h: spec.height + 2 * spec.bleed };
}

// Inside this, nothing gets cut off. The roll-up's foot is outside it.
export function safeRect(spec: PrintSizeSpec): Rect {
    return { x: spec.safe, y: spec.safe, w: spec.width - 2 * spec.safe, h: spec.height - 2 * spec.safe - spec.foot };
}

// Sticker sheets: A4 portrait, 5 mm margin, cells of sticker plus bleed that touch, centred.
export function stickerSheetGrid(spec: PrintSizeSpec): { cols: number; rows: number; count: number; cell: number; origin: { x: number; y: number } } {
    const cell = spec.width + 2 * spec.bleed;
    const cols = Math.floor((STICKER_SHEET.width - 2 * STICKER_SHEET.margin) / cell);
    const rows = Math.floor((STICKER_SHEET.height - 2 * STICKER_SHEET.margin) / cell);
    return {
        cols,
        rows,
        count: cols * rows,
        cell,
        origin: { x: (STICKER_SHEET.width - cols * cell) / 2, y: (STICKER_SHEET.height - rows * cell) / 2 },
    };
}
