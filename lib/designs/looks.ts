import type { DesignNode } from '@/lib/designs/format';
import type { DesignItem } from '@/lib/designs/values/types';

// Which of a list's looks each item gets, by its place in the list. One made for the item's kind is its own. The plain
// ones take turns among the items without one, so what stands next to each other still differs. An item with a turn of
// its own keeps its look wherever it stands: -1 is the last look, before the first.
export function looksOf(items: readonly DesignItem[], looks: readonly DesignNode[]): number[] {
    const kinds = looks.map(({ marks }) => marks?.item ?? '');
    const plain = kinds.flatMap((kind, index) => (kind ? [] : [index]));
    // The compiler lets no list through without a plain one. A pack from anywhere else shows what it has.
    const turns = plain.length ? plain : [...looks.keys()];
    let next = 0;
    return items.map(({ kind, turn }) => {
        const own = kind ? kinds.indexOf(kind) : -1;
        return own >= 0 ? own : turns.at((turn ?? next++) % turns.length)!;
    });
}
