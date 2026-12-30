import { describe, expect, it } from 'vitest';

import * as moves from '@/lib/site/motion/qr';

// One line per movement, whatever order its parts were written in.
function written(value: unknown): string {
    return JSON.stringify(value, (_, part) => {
        if (part === Infinity) return 'Infinity';
        if (typeof part !== 'object' || part === null || Array.isArray(part)) return part;
        return Object.fromEntries(Object.entries(part).sort(([a], [b]) => a.localeCompare(b)));
    });
}

describe('the movements of the QR photos page', () => {
    // The snapshot is what the boards' percentages gave when the page was built.
    it('stay exactly as they were', () => {
        const { eventRingMove, heroAlbumMove, ...fixed } = moves;
        const all = { ...fixed, eventRings: [0, 1, 2, 3].map(eventRingMove), heroAlbums: [25, 33.3].map(heroAlbumMove) };
        expect(
            Object.entries(all)
                .map(([name, move]) => `${name} ${written(move)}`)
                .sort(),
        ).toMatchSnapshot();
    });
});
