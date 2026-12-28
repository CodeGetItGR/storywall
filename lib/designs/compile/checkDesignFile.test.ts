import { strToU8, zipSync } from 'fflate';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { checkDesignFile } from '@/lib/designs/compile/checkDesignFile';
import type { DesignFiles } from '@/lib/designs/compile/compileDesign';
import { smallDesign } from '@/lib/designs/compile/testDesign';
import { MAX_ZIP_BYTES } from '@/lib/designs/compile/zip';

const zipped = (files: DesignFiles) => new File([zipSync(Object.fromEntries(files))], 'design.zip');
const codes = (result: Awaited<ReturnType<typeof checkDesignFile>>) => result!.problems.map(({ code, detail }) => [code, detail]);

beforeEach(() => vi.stubGlobal('createImageBitmap', async () => ({ width: 100, height: 200, close: () => {} })));
afterEach(() => vi.unstubAllGlobals());

describe('checkDesignFile', () => {
    it('gives the pack, the files and the size of a file with nothing wrong in it', async () => {
        const file = zipped(smallDesign());
        const result = await checkDesignFile(file, null);
        expect(codes(result)).toEqual([]);
        expect(result!.design.pack).not.toBeNull();
        expect(result!.design.details).toEqual({ name: 'Small', eventType: 'BAPTISM', card: null });
        expect([...result!.files.keys()]).toContain('img/a.webp');
        expect(result!.fileBytes).toBe(file.size);
    });

    it('is null for what isn’t a zip', async () => {
        expect(await checkDesignFile(new File(['a letter'], 'letter.zip'), null)).toBeNull();
    });

    it('says a file is too big without opening it', async () => {
        const file = new File(['x'], 'big.zip');
        Object.defineProperty(file, 'size', { value: MAX_ZIP_BYTES + 1 });
        const read = vi.spyOn(file, 'arrayBuffer');
        expect(codes(await checkDesignFile(file, null))).toEqual([['zipTooBig', '11 MB']]);
        expect(read).not.toHaveBeenCalled();
    });

    it('lists what is wrong with the zip together with what is wrong with the design', async () => {
        const files = new Map(smallDesign({ css: '.a { behavior: url(x) }' }));
        files.set('script.js', strToU8('x') as Uint8Array<ArrayBuffer>);
        const found = codes(await checkDesignFile(zipped(files), null)).map(([code]) => code);
        expect(found).toContain('fileUnknown');
        expect(found).toContain('property');
    });

    it('refuses a new version made for another event type', async () => {
        expect(codes(await checkDesignFile(zipped(smallDesign()), 'BAPTISM'))).toEqual([]);
        expect(codes(await checkDesignFile(zipped(smallDesign()), 'WEDDING'))).toEqual([['eventType', 'BAPTISM']]);
    });
});
