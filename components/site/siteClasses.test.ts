// @vitest-environment node
import { globSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const FILES = globSync('components/site/**/*.tsx').filter((file) => !/\.(test|stories)\.tsx$/.test(file));

describe('the classes of the new pages', () => {
    // Tailwind 4 writes translate-*, scale-* and rotate-* as properties of their own. A hand-made transition list that
    // says "transform" leaves them out, so the piece jumps. (transition-transform covers all four.)
    it('never glide "transform" where translate, scale or rotate move', () => {
        expect(FILES.length).toBeGreaterThan(100);
        const wrong = FILES.filter((file) => /transition-\[[^\]]*\btransform\b[^\]]*\]/.test(readFileSync(file, 'utf8')));
        expect(wrong).toEqual([]);
    });

    // Safari's zoom leaves lengths in rem as they are, and almost every size here is one.
    it('never use zoom', () => {
        expect(FILES.filter((file) => /\[zoom:/.test(readFileSync(file, 'utf8')))).toEqual([]);
    });
});
