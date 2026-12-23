import { STICKER_ARRANGEMENTS, type StickerSpot, TITLE_STICKERS } from '@/lib/invitation/graduatesStyles';
import { decorationRatio } from '@/lib/printDesigns/decorations';
import type { Rect } from '@/lib/printDesigns/printSpecs';
import type { LookRecipe } from '@/lib/printDesigns/templates';
import { decoration, graduateGroup, headline } from '@/lib/printDesigns/templates/parts';

function atSpot(target: Rect, spot: StickerSpot, w: number, h: number): Rect {
    const left = spot.endsWith('left');
    const top = spot.startsWith('top');
    return { x: left ? target.x - w * 0.3 : target.x + target.w - w * 0.7, y: top ? target.y - h * 0.3 : target.y + target.h - h * 0.7, w, h };
}

// Plain plus die-cut stickers around each photo and the title, placed by the graduate's position.
export const stickersLook: LookRecipe = {
    stickerFrame: 'rounded',
    stickerDecoration: 'star',
    headerFont: 'comfortaa',
    header: (header) => {
        const items = headline(header, 'comfortaa');
        if (header.h <= 0) return items;
        const size = header.h * 0.5;
        return [
            ...items,
            ...TITLE_STICKERS.map((s, i) =>
                decoration(
                    `title-sticker-${i}`,
                    {
                        ...atSpot({ ...header, x: header.x + header.w * 0.12, w: header.w * 0.76 }, s.spot, size, size * decorationRatio(s.kind)),
                        y: header.y + header.h * 0.25,
                    },
                    s.kind,
                    s.tilt,
                ),
            ),
        ];
    },
    cell: (cell, slot, index) => {
        const { items, photo } = graduateGroup(cell, slot, {
            frame: 'rounded',
            aspect: 370 / 300,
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
