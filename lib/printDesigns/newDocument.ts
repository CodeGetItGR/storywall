import type { Graduate } from '@/lib/invitation/sections';
import { MAX_GRADUATE_TEXT, MAX_PRINT_GRADUATES, type PrintDesignDocument } from '@/lib/printDesigns/document';
import type { PaletteKey, PrintLook, StickerVariant } from '@/lib/printDesigns/keys';
import { printSize, type PrintSizeKey } from '@/lib/printDesigns/printSpecs';
import { buildTemplate } from '@/lib/printDesigns/templates';

export type NewPrintInput = {
    size: PrintSizeKey;
    look: PrintLook;
    variant?: StickerVariant;
    palette: PaletteKey;
    // The event's graduates list, in order (the feed cover's list).
    graduates: readonly Pick<Graduate, 'id' | 'name' | 'degree' | 'university' | 'photo'>[];
};

// The graduates are copied once, all ticked (spec §2, §6.1). The feed allows longer texts than a design.
export function newPrintDocument(input: NewPrintInput): PrintDesignDocument {
    const spec = printSize(input.size);
    const graduates = input.graduates.slice(0, MAX_PRINT_GRADUATES).map((g) => ({
        id: g.id,
        ticked: true,
        name: g.name.slice(0, MAX_GRADUATE_TEXT.name),
        degree: g.degree.slice(0, MAX_GRADUATE_TEXT.degree),
        university: g.university.slice(0, MAX_GRADUATE_TEXT.university),
        ...(g.photo ? { photo: { kind: 'invitation' as const, ref: g.photo } } : {}),
    }));
    const variant = spec.product === 'stickers' ? (input.variant ?? 'photo') : undefined;
    return {
        version: 1,
        product: spec.product,
        size: input.size,
        look: input.look,
        ...(variant ? { variant } : {}),
        palette: input.palette,
        edited: false,
        graduates,
        items: buildTemplate({ look: input.look, spec, variant, ticked: graduates.length }),
    };
}
