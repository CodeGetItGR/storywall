import { describe, expect, it } from 'vitest';

import { keptDesign } from '@/components/designs/proof/keptDesign';
import { compileSmall } from '@/lib/designs/compile/testDesign';
import { maskedPictures, readFeedDesign } from '@/lib/designs/feedDesign';

const word = { el: 'Λέξη', en: 'Word' };
const ofCss = async (css: string) => {
    const { pack, files } = await compileSmall({ css, json: { pictures: { 'img/a.webp': word } } });
    return maskedPictures(pack!).map((id) => files[id]);
};

describe('maskedPictures', () => {
    it.each([
        ['.a { mask: url(img/a.webp) center / cover }'],
        ['.a { mask-image: linear-gradient(#000, #0000), url(img/a.webp) }'],
        ['.a { --edge: url(img/a.webp); --both: var(--edge) center; mask: var(--both) }'],
        ['@keyframes in { to { mask: url(img/a.webp) } } .a { animation: in 1s }'],
    ])('finds the picture in %s', async (css) => {
        expect(await ofCss(css)).toEqual(['img/a.webp']);
    });

    it('leaves out a picture that is only drawn, and stops at a variable that names itself', async () => {
        expect(await ofCss('.a { background: url(img/a.webp); mask: linear-gradient(#000, #0000) }')).toEqual([]);
        expect(await ofCss('.a { --edge: var(--edge); mask: var(--edge); background: url(img/a.webp) }')).toEqual([]);
    });
});

describe('readFeedDesign', () => {
    const { pack, files } = keptDesign;
    const urls = Object.fromEntries(Object.keys(files).map((id) => [id, `https://pictures.test/${id}`]));

    it('gives the masks from our own address and every other picture from the server’s', () => {
        const design = readFeedDesign('to-tsirko', JSON.parse(JSON.stringify(pack)), urls)!;
        const masks = maskedPictures(pack!);
        expect(masks.length).toBeGreaterThan(0);
        for (const id of Object.keys(files))
            expect(design.urls[id]).toBe(masks.includes(id) ? `/api/design-pictures/to-tsirko/${id}` : `https://pictures.test/${id}`);
        expect(design.pack).toEqual(pack);
    });

    it('is null for no pack and for one this app can’t draw', () => {
        expect(readFeedDesign('to-tsirko', null, urls)).toBeNull();
        expect(readFeedDesign('to-tsirko', { ...pack, format: 2 }, urls)).toBeNull();
    });
});
