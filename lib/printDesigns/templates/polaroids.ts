import type { PrintItem } from '@/lib/printDesigns/document';
import type { LookRecipe } from '@/lib/printDesigns/templates';
import { bind, headline, PORTRAIT_CROP, text, turnAbout } from '@/lib/printDesigns/templates/parts';

// A white polaroid tilted a little, alternating; the name written in its bottom margin; degree and
// university under it.
const POLAROID_ASPECT = 1 / 1.18;

export const polaroidsLook: LookRecipe = {
    stickerFrame: 'polaroid',
    stickerDecoration: 'star',
    headerFont: 'comfortaa',
    header: (header) => headline(header, 'comfortaa'),
    cell: (cell, slot, index) => {
        const pad = Math.min(cell.w, cell.h) * 0.08;
        const inner = { x: cell.x + pad, y: cell.y + pad, w: cell.w - 2 * pad, h: cell.h - 2 * pad };
        const below = Math.min(inner.h * 0.2, inner.w * 0.24);
        const w = Math.min(inner.w * 0.86, (inner.h - below) * POLAROID_ASPECT);
        const h = w / POLAROID_ASPECT;
        const photo = { x: inner.x + (inner.w - w) / 2, y: inner.y + (inner.h - below - h) / 2, w, h };
        const tilt = index % 2 === 0 ? -3 : 3;
        const pivot = { x: photo.x + w / 2, y: photo.y + h / 2 };
        const id = typeof slot === 'number' ? `g${slot}` : 'ge';
        const name = { x: photo.x + w * 0.08, y: photo.y + w * 0.98, w: w * 0.84, h: h - w * 1.02 };
        const items: PrintItem[] = [
            {
                id: `${id}-photo`,
                type: 'photo',
                ...photo,
                rotation: tilt,
                frame: 'polaroid',
                source: bind(slot, 'photo'),
                crop: { ...PORTRAIT_CROP },
            },
            turnAbout(text(`${id}-name`, name, bind(slot, 'name'), { font: 'comfortaa', size: name.h * 0.4, weight: 'bold' }), pivot, tilt),
            text(`${id}-degree`, { x: inner.x, y: photo.y + h + below * 0.12, w: inner.w, h: below * 0.4 }, bind(slot, 'degree'), {
                font: 'noto-sans',
                size: below * 0.4 * 0.5,
            }),
            text(`${id}-university`, { x: inner.x, y: photo.y + h + below * 0.55, w: inner.w, h: below * 0.4 }, bind(slot, 'university'), {
                font: 'noto-sans',
                size: below * 0.4 * 0.5,
            }),
        ];
        return items;
    },
};
