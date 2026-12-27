import { describe, expect, it } from 'vitest';

import { compileDesign } from '@/lib/designs/compile/compileDesign';
import { circusFiles, compileSmall, measure } from '@/lib/designs/compile/testDesign';
import { designCss, inlineStyle, pictureVars } from '@/lib/designs/styles';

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

    // Every selector names something only a design has, so none can reach the rest of the app.
    it('stays inside the design', async () => {
        const { pack } = await compileDesign(circusFiles(), { measure });
        const selectors = pack!.rules.flatMap((rule) => rule.selector.split(', '));
        expect(selectors.filter((selector) => !/dz[-_)]/.test(selector))).toEqual([]);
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
});
