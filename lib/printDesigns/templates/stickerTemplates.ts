import { decorationRatio } from '@/lib/printDesigns/decorations';
import type { PrintItem } from '@/lib/printDesigns/document';
import type { StickerVariant } from '@/lib/printDesigns/keys';
import { bleedRect, type PrintSizeSpec } from '@/lib/printDesigns/printSpecs';
import type { LookRecipe } from '@/lib/printDesigns/templates';
import { bind, decoration, PORTRAIT_CROP, text } from '@/lib/printDesigns/templates/parts';

// One sticker, bound with slot 'each' so every copy on the sheet takes the next ticked graduate.
// Text boxes stay inside the round sticker's safe circle (checked in index.test.ts).
export function stickerItems(recipe: LookRecipe, spec: PrintSizeSpec, variant: StickerVariant): PrintItem[] {
    const s = spec.width;
    if (variant === 'photo') {
        const bleed = bleedRect(spec);
        const items: PrintItem[] = [
            {
                id: 'bleed-photo',
                type: 'photo',
                ...bleed,
                rotation: 0,
                frame: 'rect',
                source: bind('each', 'photo'),
                crop: { ...PORTRAIT_CROP },
            },
            {
                id: 'name-band',
                type: 'shape',
                shape: 'rect',
                x: bleed.x,
                y: s * 0.64,
                w: bleed.w,
                h: s * 0.18,
                rotation: 0,
                fill: 'ink',
                stroke: null,
                strokeWidth: 0,
                opacity: 0.45,
            },
            text('name', { x: s * 0.22, y: s * 0.66, w: s * 0.56, h: s * 0.14 }, bind('each', 'name'), {
                font: recipe.headerFont,
                size: s * 0.14 * 0.42,
                weight: 'bold',
                color: 'white',
            }),
        ];
        if (recipe.stickerDecoration) {
            // Small, up on the right, so it never sits on the face.
            const ratio = decorationRatio(recipe.stickerDecoration);
            const w = Math.min(s * 0.16, (s * 0.16) / ratio);
            const h = w * ratio;
            const centre = spec.shape === 'round' ? { x: s * 0.72, y: s * 0.29 } : { x: s * 0.83, y: s * 0.17 };
            items.push(decoration('decoration', { x: centre.x - w / 2, y: centre.y - h / 2, w, h }, recipe.stickerDecoration));
        }
        return items;
    }
    const kind = recipe.stickerDecoration ?? 'cap';
    const w = s * 0.46;
    const h = Math.min(w * decorationRatio(kind), s * 0.36);
    return [
        decoration('decoration', { x: (s - h / decorationRatio(kind)) / 2, y: s * 0.16, w: h / decorationRatio(kind), h }, kind),
        text('name', { x: s * 0.2, y: s * 0.58, w: s * 0.6, h: s * 0.14 }, bind('each', 'name'), {
            font: recipe.headerFont,
            size: s * 0.14 * 0.42,
            weight: 'bold',
        }),
        text('year', { x: s * 0.3, y: s * 0.74, w: s * 0.4, h: s * 0.08 }, bind('each', 'year'), {
            font: 'noto-sans',
            size: s * 0.08 * 0.5,
            color: 'accent',
        }),
    ];
}
