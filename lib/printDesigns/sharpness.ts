import { photoKey, resolvePhoto } from '@/lib/printDesigns/bindings';
import type { PhotoItem, PrintDesignDocument } from '@/lib/printDesigns/document';
import { cropPlacement, frameWindow, type PhotoInfo, uprightSize } from '@/lib/printDesigns/photoGeometry';
import { printSize } from '@/lib/printDesigns/printSpecs';

const MM_PER_INCH = 25.4;

// Pixels across the printed image divided by its printed width in inches.
export function photoDpi(item: PhotoItem, info: PhotoInfo): number {
    const upright = uprightSize(info);
    const placed = cropPlacement(frameWindow(item.frame, item), upright, item.crop);
    return upright.w / (placed.w / MM_PER_INCH);
}

export function lowResPhotos(doc: PrintDesignDocument, ctx: { photos: Readonly<Record<string, PhotoInfo>>; eachIndex?: number }): string[] {
    const { minDpi } = printSize(doc.size);
    return doc.items
        .filter((item): item is PhotoItem => item.type === 'photo' && !item.hidden)
        .filter((item) => {
            const source = resolvePhoto(doc, item.source, ctx.eachIndex);
            const info = source ? ctx.photos[photoKey(source)] : undefined;
            return info !== undefined && photoDpi(item, info) < minDpi;
        })
        .map((item) => item.id);
}
