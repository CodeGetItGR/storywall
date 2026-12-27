import { describe, expect, it } from 'vitest';

import { compileDesign } from '@/lib/designs/compile/compileDesign';
import { circusFiles, compileSmall, measure } from '@/lib/designs/compile/testDesign';
import { selectorSchema } from '@/lib/designs/format';
import { designCss, inlineStyle, pictureVars, styleOver } from '@/lib/designs/styles';

const cssOf = async (css: string) => designCss((await compileSmall({ css })).pack!);

describe('designCss', () => {
    it('writes a rule for when it counts', async () => {
        expect(await cssOf('.a { color: red }')).toBe('.dz-a{color:red}');
        expect(await cssOf('@media (min-width: 600px) { .a { color: red } }')).toBe('@container dz (min-width:600px){.dz-a{color:red}}');
        expect(await cssOf('@media (hover: hover) { .a:hover { color: red } }')).toBe('@media (hover:hover){.dz-a:hover{color:red}}');
        expect(await cssOf('@media (prefers-reduced-motion: reduce) { .a, .b { color: red } }')).toBe(
            ':where(.dz_still) .dz-a, :where(.dz_still) .dz-b{color:red}',
        );
        expect(await cssOf('@media (prefers-reduced-motion: reduce) { .a:is(.b, .c) { color: red } }')).toBe(
            ':where(.dz_still) .dz-a:is(.dz-b,.dz-c){color:red}',
        );
        expect(await cssOf('@keyframes nod { from { rotate: 1deg } 50%, to { rotate: 2deg } }')).toBe(
            '@keyframes dz-nod{from{rotate:1deg}50%,to{rotate:2deg}}',
        );
    });

    it('keeps every rule and every style, in the order they were written', async () => {
        expect(await cssOf('.b { color: red; margin: 1px } .a { margin: 2px; color: blue }')).toBe(
            '.dz-b{color:red;margin:1px}\n.dz-a{margin:2px;color:blue}',
        );
    });

    // Every selector ends on something only a design has, so none can reach the rest of the app.
    it('stays inside the design', async () => {
        const { pack } = await compileDesign(circusFiles(), { measure });
        const lines = designCss(pack!).split('\n');
        const rules = lines.filter((line) => !line.startsWith('@keyframes'));
        const selectors = rules.map((rule) => rule.slice(0, rule.lastIndexOf('{')).replace(/^@[^{]*\{/, ''));
        expect(selectors).toHaveLength(pack!.rules.length);
        expect(selectors.filter((selector) => !selectorSchema.safeParse(selector).success)).toEqual([]);
    });
});

describe('pictureVars', () => {
    it('gives each picture its address, or only the outer element’s', async () => {
        const { pack } = await compileSmall({ css: '.a { background: url(img/a.webp) }' });
        const [id] = Object.keys(pack!.pictures);
        expect(pictureVars(pack!, { [id]: 'https://media/a"b' })).toEqual({ '--p1': 'url("https://media/a%22b")' });
        expect(pictureVars(pack!, { [id]: 'https://media/a' }, 'root')).toEqual({});
        expect(pictureVars(pack!, {})).toEqual({});
    });

    it('gives the outer element the ones it draws itself', async () => {
        const { pack } = await compileSmall({ css: 'body { background: url(img/a.webp) }' });
        const [id] = Object.keys(pack!.pictures);
        expect(pictureVars(pack!, { [id]: 'https://media/a' }, 'root')).toEqual({ '--p1': 'url("https://media/a")' });
    });

    // Each of these would end the quoted address, and the rest of it would count as styles.
    it('keeps an address inside its quotes', async () => {
        const { pack } = await compileSmall({ css: '.a { background: url(img/a.webp) }' });
        const [id] = Object.keys(pack!.pictures);
        expect(pictureVars(pack!, { [id]: 'https://media/"\\\n\r\f' })).toEqual({ '--p1': 'url("https://media/%22%5C%0A%0D%0C")' });
    });
});

describe('inlineStyle', () => {
    it('uses React’s names, and leaves variables alone', () => {
        expect(
            inlineStyle([
                ['transform-origin', '50% 0'],
                ['--ring', 'red'],
                ['-webkit-mask', 'none'],
            ]),
        ).toEqual({ transformOrigin: '50% 0', '--ring': 'red', WebkitMask: 'none' });
    });

    // React writes them in this order, so a margin written last must also stand last.
    it('puts a style written twice where it was written last', () => {
        const style = inlineStyle([
            ['margin', '1px'],
            ['margin-top', '2px'],
            ['margin', '3px'],
        ]);
        expect(Object.entries(style)).toEqual([
            ['marginTop', '2px'],
            ['margin', '3px'],
        ]);
    });
});

describe('styleOver', () => {
    it('puts the one on top last, also after a shorthand', () => {
        const design = { marginTop: '2px', margin: '3px', color: 'red' };
        expect(Object.entries(styleOver(design, { marginTop: '9px' }))).toEqual([
            ['margin', '3px'],
            ['color', 'red'],
            ['marginTop', '9px'],
        ]);
    });
});
