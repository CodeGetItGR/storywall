// @vitest-environment node
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { samePicture, sizeOf, toWebp } from './pictures';

const plain = (width: number, background: string) => sharp({ create: { width, height: 40, channels: 4, background } });

describe('sizeOf', () => {
    it('reads the size off the picture itself', async () => {
        expect(await sizeOf(await toWebp(await plain(31, '#ffffff').png().toBuffer()))).toEqual({ width: 31, height: 40 });
    });
});

describe('samePicture', () => {
    it('takes the same screen saved twice as unchanged', async () => {
        const png = await plain(40, '#ff7a59').png().toBuffer();
        expect(await samePicture(await toWebp(png), await toWebp(png))).toBe(true);
    });

    it('sees another colour, a small mark and another size', async () => {
        const before = await toWebp(await plain(40, '#ffffff').png().toBuffer());
        const other = await toWebp(await plain(40, '#000000').png().toBuffer());
        const mark = await plain(8, '#000000').resize(8, 8).png().toBuffer();
        const marked = await toWebp(
            await plain(40, '#ffffff')
                .composite([{ input: mark, left: 4, top: 4 }])
                .png()
                .toBuffer(),
        );
        const wider = await toWebp(await plain(41, '#ffffff').png().toBuffer());
        expect(await samePicture(before, other)).toBe(false);
        expect(await samePicture(before, marked)).toBe(false);
        expect(await samePicture(before, wider)).toBe(false);
    });

    it('ignores a few pixels of text smoothing, but not a slightly different background', async () => {
        const page = (background: string) => sharp({ create: { width: 300, height: 300, channels: 4, background } });
        const speck = await plain(1, '#e0e0e0').resize(1, 1).png().toBuffer();
        const before = await toWebp(await page('#ffffff').png().toBuffer());
        const smoothed = await toWebp(
            await page('#ffffff')
                .composite([{ input: speck, left: 50, top: 50 }])
                .png()
                .toBuffer(),
        );
        const tinted = await toWebp(await page('#f5f5f5').png().toBuffer());
        expect(await samePicture(before, smoothed)).toBe(true);
        expect(await samePicture(before, tinted)).toBe(false);
    });

    it('keeps a transparent page transparent', async () => {
        const { data } = await sharp(await toWebp(await plain(10, '#00000000').png().toBuffer()))
            .ensureAlpha()
            .raw()
            .toBuffer({ resolveWithObject: true });
        expect(data[3]).toBe(0);
    });
});
