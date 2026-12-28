import sharp from 'sharp';
import { expect, it } from 'vitest';

import { compileDesign } from '@/lib/designs/compile/compileDesign';
import { circusFiles } from '@/lib/designs/compile/testDesign';

// Red after a change to the designer's files. This writes the pack anew:
// npx vitest run components/designs/proof/keptDesign.test.ts -u
it('is what the designer’s files compile to now', async () => {
    const { pack, files, problems } = await compileDesign(circusFiles(), {
        measure: async (bytes) => {
            const { width, height } = await sharp(bytes).metadata();
            return { width, height };
        },
    });
    expect(problems).toEqual([]);
    await expect(JSON.stringify({ pack, files })).toMatchFileSnapshot('keptDesign.json');
});
