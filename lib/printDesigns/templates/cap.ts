import { decorationRatio } from '@/lib/printDesigns/decorations';
import type { LookRecipe } from '@/lib/printDesigns/templates';
import { decoration, graduateGroup, headline } from '@/lib/printDesigns/templates/parts';

// Plain plus a tilted cap on the photo's top corner: left on the 1st, 3rd… graduate, right on the others.
export const capLook: LookRecipe = {
    stickerFrame: 'rounded',
    stickerDecoration: 'cap',
    headerFont: 'noto-serif',
    header: (header) => headline(header, 'noto-serif'),
    cell: (cell, slot, index) => {
        const { items, photo } = graduateGroup(cell, slot, {
            frame: 'rounded',
            aspect: 370 / 300,
            nameFont: 'noto-serif',
            bodyFont: 'noto-sans',
            photoWidth: 0.82,
            topRoom: 0.12,
        });
        const w = photo.w * 0.42;
        const h = w * decorationRatio('cap');
        const left = index % 2 === 0;
        const x = left ? photo.x - w * 0.12 : photo.x + photo.w - w * 0.88;
        const id = typeof slot === 'number' ? `g${slot}` : 'ge';
        return [...items, decoration(`${id}-cap`, { x, y: photo.y - h * 0.5, w, h }, 'cap', left ? -14 : 14)];
    },
};
