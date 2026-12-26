import { isItemUnused } from '@/lib/printDesigns/bindings';
import type { PrintDesignDocument, PrintItem } from '@/lib/printDesigns/document';
import { boxCorners, rectContains } from '@/lib/printDesigns/geometry';
import { printSize, type PrintSizeSpec, safeRect } from '@/lib/printDesigns/printSpecs';
import { FULL_BLEED_IDS } from '@/lib/printDesigns/templates';

export type SafeCheck = { pastLine: string[]; blockingText: string[] };

// A background that covers the whole trim, or a template item made to, runs into the bleed on purpose.
function runsIntoBleed(item: PrintItem, spec: PrintSizeSpec): boolean {
    return (
        FULL_BLEED_IDS.has(item.id) ||
        (item.rotation === 0 && item.x <= 0 && item.y <= 0 && item.x + item.w >= spec.width && item.y + item.h >= spec.height)
    );
}

function inside(item: PrintItem, spec: PrintSizeSpec): boolean {
    const corners = boxCorners(item);
    if (spec.shape === 'round') {
        const r = spec.width / 2 - spec.safe;
        return corners.every((p) => Math.hypot(p.x - spec.width / 2, p.y - spec.height / 2) <= r + 0.01);
    }
    const safe = safeRect(spec);
    return corners.every((p) => rectContains(safe, p));
}

// Spec §5.3: everything past the line gets a red outline; only text blocks the download.
export function checkSafeArea(doc: PrintDesignDocument, eachIndex = 0): SafeCheck {
    const spec = printSize(doc.size);
    const past = doc.items.filter((item) => !item.hidden && !isItemUnused(doc, item, eachIndex) && !runsIntoBleed(item, spec) && !inside(item, spec));
    return { pastLine: past.map((i) => i.id), blockingText: past.filter((i) => i.type === 'text').map((i) => i.id) };
}
