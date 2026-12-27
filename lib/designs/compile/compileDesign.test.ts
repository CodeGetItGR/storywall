import { describe, expect, it } from 'vitest';

import { compileDesign } from '@/lib/designs/compile/compileDesign';
import { circusFiles, compileSmall, measure, PLAIN_SECTION } from '@/lib/designs/compile/testDesign';

const section = (inside: string) => PLAIN_SECTION.replace('</section>', `${inside}</section>`);
const problemsOf = async (design: Parameters<typeof compileSmall>[0]) =>
    (await compileSmall(design)).problems.map(({ code, detail }) => [code, detail]);

describe('the circus', () => {
    it('compiles without a problem', async () => {
        const { pack, problems, files } = await compileDesign(circusFiles(), { measure });
        expect(problems).toEqual([]);
        expect(Object.keys(pack?.sections ?? {})).toEqual(['parents', 'godparents']);
        expect(Object.keys(pack?.pictures ?? {})).toHaveLength(13);
        expect(Object.values(files)).toContain('img/tiger.webp');
        expect(JSON.stringify(pack)).not.toMatch(/url\(|https?:|<|javascript/i);
    });

    it('gives the same pack every time', async () => {
        const [one, two] = await Promise.all([compileDesign(circusFiles(), { measure }), compileDesign(circusFiles(), { measure })]);
        expect(one).toEqual(two);
    });
});

describe('elements', () => {
    it.each([
        [{ body: section('<script>alert(1)</script>') }, 'tag', 'script'],
        [{ head: '<script src="https://example.com/x.js"></script>' }, 'tag', 'script'],
        [{ body: section('<iframe src="https://example.com"></iframe>') }, 'tag', 'iframe'],
        [{ body: section('<a href="https://example.com"></a>') }, 'tag', 'a'],
        [{ body: section('<form></form>') }, 'tag', 'form'],
        [{ body: section('<svg onload="alert(1)"></svg>') }, 'tag', 'svg'],
        [{ body: section('<img src="img/a.webp" onerror="alert(1)">') }, 'attribute', 'onerror (img)'],
        [{ body: section('<div onclick="alert(1)"></div>') }, 'attribute', 'onclick (div)'],
        [{ body: section('<img src="https://example.com/a.png">') }, 'pictureMissing', 'https://example.com/a.png'],
        [{ body: section('<img srcset="https://example.com/a.png 2x" src="img/a.webp">') }, 'attribute', 'srcset (img)'],
        [{ body: section('<div style="position: fixed"></div>') }, 'position', 'fixed'],
        [{ body: section('<p>Hello</p>') }, 'looseText', 'Hello'],
        [{ body: section('<p data-text="nothing"></p>') }, 'placeUnknown', 'nothing'],
        [{ body: section('<div data-on-tap="jump"></div>') }, 'tapButton', 'div'],
        [{ body: section('<button></button>') }, 'buttonName', 'button'],
        [{ body: section('<button data-label="horse"></button>') }, 'label', 'horse'],
        [{ body: section('<div data-scroll></div>') }, 'mark', 'data-scroll'],
        [{ body: section('<div id="a b"></div>') }, 'attribute', 'id="a b"'],
        [{ body: '<div></div>' }, 'outsideSection', 'div'],
        [{ body: '<section data-section="party"></section>' }, 'sectionUnknown', 'party'],
        [{ body: PLAIN_SECTION + PLAIN_SECTION }, 'sectionTwice', 'godparents'],
        [{ body: '<section data-section="godparents"></section>' }, 'placeMissing', 'name'],
        [{ json: { texts: {} } }, 'headingWords', 'heading'],
        [{ json: { pictures: {} } }, 'pictureWords', 'img/a.webp'],
        [{ json: { colors: {} } }, 'designFile', 'colors.text'],
    ])('refuses %j', async (design, code, detail) => {
        expect(await problemsOf(design)).toContainEqual([code, detail]);
    });

    it('leaves out the designer’s own checker', async () => {
        expect((await compileSmall({ body: `${PLAIN_SECTION}<script src="design-kit.js"></script>` })).problems).toEqual([]);
    });

    it('says which file is missing', async () => {
        const { problems } = await compileDesign(new Map(), { measure });
        expect(problems).toEqual([
            { code: 'fileMissing', detail: 'index.html' },
            { code: 'fileMissing', detail: 'design.json' },
        ]);
    });
});
