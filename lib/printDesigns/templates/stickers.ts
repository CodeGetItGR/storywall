import { STICKER_ARRANGEMENTS, type StickerSpot, TITLE_STICKERS } from '@/lib/invitation/graduatesStyles';
import { decorationRatio } from '@/lib/printDesigns/decorations';
import type { Rect } from '@/lib/printDesigns/printSpecs';
import type { LookRecipe } from '@/lib/printDesigns/templates';
import { decoration, graduateGroup, headline } from '@/lib/printDesigns/templates/parts';

// Bottom stickers stay on the photo, so they never cover the name under it.
function atSpot(target: Rect, spot: StickerSpot, w: number, h: number): Rect {
    const left = spot.endsWith('left');
    const top = spot.startsWith('top');
    return { x: left ? target.x - w * 0.3 : target.x + target.w - w * 0.7, y: top ? target.y - h * 0.3 : target.y + target.h - h * 1.08, w, h };
}

// Plain plus die-cut stickers around each photo and the title, placed by the graduate's position.
export const stickersLook: LookRecipe = {
    stickerFrame: 'rounded',
    stickerDecoration: 'star',
    headerFont: 'comfortaa',
    header: (header) => {
        if (header.h <= 0) return [];
        // One sticker on each side of the title, close to it on wide banners.
        const size = Math.min(header.h * 0.5, header.w * 0.08);
        const w = Math.min(header.w, header.h * 7);
        const x = header.x + (header.w - w) / 2;
        const side = size * 1.35;
        return [
            ...headline({ ...header, x: x + side, w: w - 2 * side }, 'comfortaa'),
            ...TITLE_STICKERS.map((s, i) => {
                const h = size * decorationRatio(s.kind);
                const left = s.spot.endsWith('left');
                const box = { x: left ? x + size * 0.15 : x + w - size * 1.15, y: header.y + (header.h - h) / 2, w: size, h };
                return decoration(`title-sticker-${i}`, box, s.kind, s.tilt);
            }),
        ];
    },
    cell: (cell, slot, index) => {
        const { items, photo } = graduateGroup(cell, slot, {
            frame: 'rounded',
            aspect: 1,
            nameFont: 'comfortaa',
            bodyFont: 'noto-sans',
            photoWidth: 0.84,
            topRoom: 0.06,
        });
        const id = typeof slot === 'number' ? `g${slot}` : 'ge';
        const arrangement = STICKER_ARRANGEMENTS[index % STICKER_ARRANGEMENTS.length];
        const size = photo.w * 0.26;
        return [
            ...items,
            ...arrangement.map((s, i) =>
                decoration(`${id}-sticker-${i}`, atSpot(photo, s.spot, size, size * decorationRatio(s.kind)), s.kind, s.tilt),
            ),
        ];
    },
};
