import type { PrintItem } from '@/lib/printDesigns/document';
import type { LookRecipe } from '@/lib/printDesigns/templates';
import { bind, headline, PORTRAIT_CROP, text } from '@/lib/printDesigns/templates/parts';

// A minimal magazine cover per graduate: the photo fills a 4:5 card, a thin white frame inside its
// edge, the university small at the top, name and degree at the bottom, soft dark bands for reading.
export const coverLook: LookRecipe = {
    stickerFrame: 'rect',
    stickerDecoration: 'books',
    headerFont: 'gfs-didot',
    header: (header) => headline(header, 'gfs-didot'),
    cell: (cell, slot) => {
        const pad = Math.min(cell.w, cell.h) * 0.04;
        const inner = { x: cell.x + pad, y: cell.y + pad, w: cell.w - 2 * pad, h: cell.h - 2 * pad };
        const w = Math.min(inner.w, inner.h * 0.8);
        const h = w / 0.8;
        const c = { x: inner.x + (inner.w - w) / 2, y: inner.y + (inner.h - h) / 2, w, h };
        const id = typeof slot === 'number' ? `g${slot}` : 'ge';
        const f = w * 0.04;
        const items: PrintItem[] = [
            { id: `${id}-photo`, type: 'photo', ...c, rotation: 0, frame: 'rect', source: bind(slot, 'photo'), crop: { ...PORTRAIT_CROP } },
            {
                id: `${id}-fade-top`,
                type: 'shape',
                shape: 'rect',
                x: c.x,
                y: c.y,
                w,
                h: h * 0.18,
                rotation: 0,
                fill: 'ink',
                stroke: null,
                strokeWidth: 0,
                opacity: 0.35,
            },
            {
                id: `${id}-fade-bottom`,
                type: 'shape',
                shape: 'rect',
                x: c.x,
                y: c.y + h * 0.7,
                w,
                h: h * 0.3,
                rotation: 0,
                fill: 'ink',
                stroke: null,
                strokeWidth: 0,
                opacity: 0.35,
            },
            {
                id: `${id}-frame`,
                type: 'shape',
                shape: 'rect',
                x: c.x + f,
                y: c.y + f,
                w: w - 2 * f,
                h: h - 2 * f,
                rotation: 0,
                fill: null,
                stroke: 'white',
                strokeWidth: w * 0.006,
            },
            text(`${id}-university`, { x: c.x + 2 * f, y: c.y + 1.6 * f, w: w - 4 * f, h: h * 0.08 }, bind(slot, 'university'), {
                font: 'noto-sans',
                size: h * 0.08 * 0.4,
                color: 'white',
            }),
            text(`${id}-name`, { x: c.x + 2 * f, y: c.y + h * 0.74, w: w - 4 * f, h: h * 0.13 }, bind(slot, 'name'), {
                font: 'gfs-didot',
                size: h * 0.13 * 0.45,
                weight: 'bold',
                color: 'white',
            }),
            text(`${id}-degree`, { x: c.x + 2 * f, y: c.y + h * 0.87, w: w - 4 * f, h: h * 0.07 }, bind(slot, 'degree'), {
                font: 'noto-sans',
                size: h * 0.07 * 0.45,
                color: 'white',
            }),
        ];
        return items;
    },
};
