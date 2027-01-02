import { itemBinding, tickedGraduates } from '@/lib/printDesigns/bindings';
import type { PrintDesignDocument, PrintItem } from '@/lib/printDesigns/document';
import { boundsOf, boxCorners, rectsOverlap } from '@/lib/printDesigns/geometry';
import { printSize, type Rect, safeRect } from '@/lib/printDesigns/printSpecs';
import { buildTemplate, FULL_BLEED_IDS, groupForGraduate } from '@/lib/printDesigns/templates';

function rebuilt(doc: PrintDesignDocument): PrintDesignDocument {
    const spec = printSize(doc.size);
    return { ...doc, edited: false, items: buildTemplate({ look: doc.look, spec, variant: doc.variant, ticked: tickedGraduates(doc).length }) };
}

// The first hand edit: re-flow stops, and slot bindings follow their graduate from now on.
export function markEdited(doc: PrintDesignDocument): PrintDesignDocument {
    if (doc.edited) return doc;
    const ticked = tickedGraduates(doc);
    const pin = (item: PrintItem): PrintItem => {
        const binding = itemBinding(item);
        if (!binding || binding.slot === 'each' || binding.graduateId) return item;
        const graduateId = ticked[binding.slot]?.id;
        if (!graduateId) return item;
        const pinned = { ...binding, graduateId };
        return item.type === 'text' ? { ...item, content: pinned } : item.type === 'photo' ? { ...item, source: pinned } : item;
    };
    return { ...doc, edited: true, items: doc.items.map(pin) };
}

export function resetToTemplate(doc: PrintDesignDocument): PrintDesignDocument {
    return rebuilt(doc);
}

const boundsOfItems = (items: readonly PrintItem[]) => boundsOf(items.flatMap(boxCorners));

function moveGroup(items: PrintItem[], to: { x: number; y: number }): PrintItem[] {
    const b = boundsOfItems(items);
    return items.map((item) => ({ ...item, x: item.x - b.x + to.x, y: item.y - b.y + to.y }));
}

// Centre of the safe area, nudged down until it overlaps nothing; then the same further and further
// to each side; otherwise the centre (spec §6.2).
function firstFreeSpot(group: PrintItem[], others: readonly PrintItem[], safe: Rect): PrintItem[] {
    const b = boundsOfItems(group);
    const occupied = others.filter((i) => !FULL_BLEED_IDS.has(i.id) && !i.hidden).map((i) => boundsOf(boxCorners(i)));
    const centre = { x: safe.x + (safe.w - b.w) / 2, y: safe.y + (safe.h - b.h) / 2 };
    const step = Math.min(safe.w, safe.h) * 0.05;
    for (let shift = 0; shift <= centre.x - safe.x; shift += step) {
        for (const x of shift === 0 ? [centre.x] : [centre.x - shift, centre.x + shift]) {
            for (let y = centre.y; y + b.h <= safe.y + safe.h + 1e-6; y += step) {
                const candidate = { x, y, w: b.w, h: b.h };
                if (!occupied.some((r) => rectsOverlap(candidate, r))) return moveGroup(group, { x, y });
            }
        }
    }
    return moveGroup(group, centre);
}

export function setTicked(doc: PrintDesignDocument, graduateId: string, ticked: boolean): PrintDesignDocument {
    const graduates = doc.graduates.map((g) => (g.id === graduateId ? { ...g, ticked } : g));
    const next = { ...doc, graduates };
    if (!doc.edited) return rebuilt(next);
    if (!ticked || doc.product === 'stickers') return next;
    const already = doc.items.some((i) => itemBinding(i)?.graduateId === graduateId);
    if (already) return next;

    const spec = printSize(doc.size);
    const index = tickedGraduates(next).findIndex((g) => g.id === graduateId);
    const group = groupForGraduate(doc.look, spec, tickedGraduates(next).length, index, index)
        .filter((i) => i.type === 'photo' || i.id.endsWith('-name') || i.id.endsWith('-degree'))
        .map((item): PrintItem => {
            const id = `${item.id}-${graduateId}`;
            const binding = itemBinding(item);
            if (!binding) return { ...item, id };
            const pinned = { ...binding, graduateId };
            return item.type === 'text'
                ? { ...item, id, content: pinned }
                : item.type === 'photo'
                  ? { ...item, id, source: pinned }
                  : { ...item, id };
        });
    return { ...next, items: [...doc.items, ...firstFreeSpot(group, doc.items, safeRect(spec))] };
}
