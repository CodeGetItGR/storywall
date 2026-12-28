import { describe, expect, it } from 'vitest';

import file from '@/lib/designs/__fixtures__/packCases.json';
import { DESIGN_MARKS } from '@/lib/designs/contract';
import { designPackSchema } from '@/lib/designs/format';

// guestwall-be checks a pack by itself, and its InvitationDesignPackRulesTest runs the same file: design-pack-cases.json
// there. A rule that changes here gets its cases in the file, which is then copied over with the schema.
describe('a pack, checked here and on the server', () => {
    it.each(file.cases)('$name', ({ change, ok }) => {
        expect(designPackSchema.safeParse({ ...file.pack, ...change }).success).toBe(ok);
    });

    // The server has its own list of them.
    it('has a case with every mark', () => {
        const [rule] = file.cases.find(({ name }) => name === 'takes a selector of every mark')!.change.rules!;
        expect(rule.selector).toBe(DESIGN_MARKS.map((mark) => `.dz_${mark}`).join(', '));
    });
});
