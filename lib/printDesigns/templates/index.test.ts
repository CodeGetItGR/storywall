import { describe, expect, it } from 'vitest';

import { itemBinding } from '@/lib/printDesigns/bindings';
import { printDesignDocumentSchema } from '@/lib/printDesigns/document';
import { boundsOf, boxCorners, rectContains, rectsOverlap } from '@/lib/printDesigns/geometry';
import { PRINT_LOOKS, STICKER_VARIANTS } from '@/lib/printDesigns/keys';
import { PRINT_SIZE_KEYS, printSize, safeRect } from '@/lib/printDesigns/printSpecs';
import { buildTemplate, FULL_BLEED_IDS } from '@/lib/printDesigns/templates';

const graduates = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `g${i}`, ticked: true, name: `N${i}`, degree: 'D', university: 'U' }));

describe('buildTemplate', () => {
    for (const key of PRINT_SIZE_KEYS) {
        const spec = printSize(key);
        const variants = spec.product === 'stickers' ? STICKER_VARIANTS : [undefined];
        for (const look of PRINT_LOOKS) {
            for (const variant of variants) {
                for (const count of spec.product === 'stickers' ? [1] : [1, 2, 3, 5, 10]) {
                    it(`${key} ${look} ${variant ?? ''} with ${count}`, () => {
                        const items = buildTemplate({ look, spec, variant, ticked: count });
                        // A valid document.
                        printDesignDocumentSchema.parse({
                            version: 1,
                            product: spec.product,
                            size: key,
                            look,
                            variant,
                            palette: 'navy',
                            edited: false,
                            graduates: graduates(count),
                            items,
                        });
                        // The background comes first and is locked.
                        expect(items[0]).toMatchObject({ id: 'bg', locked: true });

                        const placed = items.filter((item) => !FULL_BLEED_IDS.has(item.id));
                        if (spec.shape === 'round') {
                            const r = spec.width / 2 - spec.safe;
                            for (const item of placed.filter((i) => i.type === 'text')) {
                                for (const p of boxCorners(item))
                                    expect(Math.hypot(p.x - spec.width / 2, p.y - spec.height / 2)).toBeLessThanOrEqual(r + 0.01);
                            }
                        } else {
                            const safe = safeRect(spec);
                            for (const item of placed) for (const p of boxCorners(item)) expect(rectContains(safe, p)).toBe(true);
                        }

                        // Different graduates' groups never overlap.
                        const groups = new Map<string, ReturnType<typeof boundsOf>[]>();
                        for (const item of placed) {
                            const binding = itemBinding(item);
                            if (!binding || binding.slot === 'each') continue;
                            const list = groups.get(String(binding.slot)) ?? [];
                            list.push(boundsOf(boxCorners(item)));
                            groups.set(String(binding.slot), list);
                        }
                        const unions = [...groups.values()].map((rects) =>
                            boundsOf(
                                rects.flatMap((r) => [
                                    { x: r.x, y: r.y },
                                    { x: r.x + r.w, y: r.y + r.h },
                                ]),
                            ),
                        );
                        for (let i = 0; i < unions.length; i++)
                            for (let j = i + 1; j < unions.length; j++) expect(rectsOverlap(unions[i], unions[j])).toBe(false);
                    });
                }
            }
        }
    }

    // Decorations sit beside the words and faces, never on them.
    for (const key of PRINT_SIZE_KEYS.filter((k) => printSize(k).product !== 'stickers')) {
        for (const count of [1, 2, 5, 10]) {
            it(`${key} keeps stickers off every text with ${count}`, () => {
                const items = buildTemplate({ look: 'stickers', spec: printSize(key), ticked: count });
                const texts = items.filter((i) => i.type === 'text').map((i) => boundsOf(boxCorners(i)));
                for (const d of items.filter((i) => i.type === 'decoration'))
                    for (const t of texts) expect(rectsOverlap(boundsOf(boxCorners(d)), t)).toBe(false);
            });
        }
    }

    for (const key of PRINT_SIZE_KEYS.filter((k) => printSize(k).product === 'stickers')) {
        for (const look of PRINT_LOOKS) {
            it(`${key} ${look} keeps the decoration off the face and inside the cut line`, () => {
                const spec = printSize(key);
                const face = { x: spec.width * 0.33, y: spec.width * 0.16, w: spec.width * 0.3, h: spec.width * 0.46 };
                const found = buildTemplate({ look, spec, variant: 'photo', ticked: 1 }).filter((i) => i.type === 'decoration');
                for (const d of found) {
                    expect(rectsOverlap(boundsOf(boxCorners(d)), face)).toBe(false);
                    for (const p of boxCorners(d))
                        if (spec.shape === 'round')
                            expect(Math.hypot(p.x - spec.width / 2, p.y - spec.height / 2)).toBeLessThanOrEqual(spec.width / 2 - spec.safe + 0.01);
                }
            });
        }
    }

    it('gives Blank only the locked background', () => {
        const items = buildTemplate({ look: 'blank', spec: printSize('poster-a3'), ticked: 3 });
        expect(items).toHaveLength(1);
    });

    it('binds one group per ticked graduate', () => {
        const items = buildTemplate({ look: 'plain', spec: printSize('banner-200x100'), ticked: 3 });
        const slots = new Set(
            items
                .map(itemBinding)
                .filter(Boolean)
                .map((b) => b!.slot),
        );
        expect([...slots].sort()).toEqual([0, 1, 2]);
    });
});
