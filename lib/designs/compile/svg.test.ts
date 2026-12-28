import { describe, expect, it } from 'vitest';

import { compileSmall, PLAIN_SECTION } from '@/lib/designs/compile/testDesign';

const section = (inside: string) => PLAIN_SECTION.replace('</section>', `${inside}</section>`);
const compile = (inside: string, css = '') => compileSmall({ body: section(inside), css });
const problemsOf = async (inside: string, css = '') => (await compile(inside, css)).problems.map(({ code, detail }) => [code, detail]);
const drawn = async (inside: string, css = '') => (await compile(inside, css)).pack?.sections.godparents?.children?.at(-1);

describe('a drawing in the page', () => {
    it('keeps its shapes and their attributes, by React’s names', async () => {
        const node = await drawn(`
            <svg class="strings" viewBox="0 0 132 150" preserveAspectRatio="none" data-decor>
                <g id="all" transform="rotate(-4.5) translate(1, 2)">
                    <path d="M38 12Q60 90 124 128
                        M66 0" fill="none" stroke="#7a4a36" stroke-width="2" stroke-linecap="round" style="opacity: 0.5"/>
                    <circle cx="50%" cy="1e2" r="4" fill="var(--red)" fill-opacity=".5"/>
                </g>
            </svg>`);
        expect(node).toEqual({
            tag: 'svg',
            space: true,
            classes: ['dz-strings', 'dz_decor'],
            marks: { decor: '' },
            draw: { viewBox: '0 0 132 150', preserveAspectRatio: 'none' },
            children: [
                {
                    tag: 'g',
                    id: 'dz-all',
                    draw: { transform: 'rotate(-4.5) translate(1, 2)' },
                    children: [
                        {
                            tag: 'path',
                            style: [['opacity', '0.5']],
                            draw: {
                                d: expect.stringMatching(/^M38 12Q60 90 124 128\s+M66 0$/),
                                fill: 'none',
                                stroke: '#7a4a36',
                                strokeWidth: '2',
                                strokeLinecap: 'round',
                            },
                        },
                        { tag: 'circle', draw: { cx: '50%', cy: '1e2', r: '4', fill: 'var(--my-red)', fillOpacity: '.5' } },
                    ],
                },
            ],
        });
    });

    it('takes every shape, and every attribute the guide knows', async () => {
        const shapes = ['g', 'path', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'rect'].map((tag) => `<${tag}/>`).join('');
        const attributes =
            'viewBox d points x y x1 y1 x2 y2 cx cy r rx ry width height transform fill stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset stroke-opacity fill-opacity fill-rule opacity preserveAspectRatio'.split(
                ' ',
            );
        expect(await problemsOf(`<svg data-label="tiger">${shapes}<path ${attributes.map((name) => `${name}="1"`).join(' ')}/></svg>`)).toEqual([]);
    });

    // As each program saves it, apart from the mark every drawing needs.
    it.each([
        [
            'Figma',
            '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" data-decor><path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C6.5 2 2 6.5 2 12Z" fill="#C43A2C"/><path d="M4 4L20 20" stroke="#4A2A22" stroke-width="2" stroke-miterlimit="10" stroke-linecap="round"/></svg>',
            { width: '24', height: '24', viewBox: '0 0 24 24', fill: 'none' },
            { fillRule: 'evenodd', d: 'M12 2C6.5 2 2 6.5 2 12Z', fill: '#C43A2C' },
            { d: 'M4 4L20 20', stroke: '#4A2A22', strokeWidth: '2', strokeMiterlimit: '10', strokeLinecap: 'round' },
        ],
        [
            'SVGO',
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" data-decor><path d="M12 2a10 10 0 1 0 0 20"/><path fill="#c43a2c" d="m4 4 16 16"/></svg>',
            { viewBox: '0 0 24 24' },
            { d: 'M12 2a10 10 0 1 0 0 20' },
            { fill: '#c43a2c', d: 'm4 4 16 16' },
        ],
        [
            'Illustrator',
            '<svg version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 9 9" xml:space="preserve" data-decor><path d="M0 0h9"/><path d="M0 9h9"/></svg>',
            { x: '0px', y: '0px', viewBox: '0 0 9 9' },
            { d: 'M0 0h9' },
            { d: 'M0 9h9' },
        ],
    ])('takes what %s saves, without what says nothing in a page', async (_, svg, ...draws) => {
        expect(await problemsOf(svg)).toEqual([]);
        const node = await drawn(svg);
        expect([node, ...node!.children!].map((one) => one!.draw)).toEqual(draws);
    });

    it('can be styled and move like the rest of the design', async () => {
        const css = '@keyframes sway { to { rotate: 3deg } } .strings path { stroke: red } svg { animation: sway 1s }';
        const { pack, problems } = await compile('<svg class="strings" data-decor><path d="M0 0h9"/></svg>', css);
        expect(problems).toEqual([]);
        expect(pack?.rules.map(({ selector }) => selector)).toEqual(['.dz-strings path:where(.dz)', 'svg:where(.dz)']);
    });

    it('is a decoration or has a name', async () => {
        expect(await problemsOf('<svg></svg>')).toEqual([['label', '<svg>']]);
        expect(await problemsOf('<svg data-label=""></svg>')).toEqual([['label', '<svg>']]);
        expect(await problemsOf('<svg data-label="horse"></svg>')).toEqual([['label', 'horse']]);
        expect(await problemsOf('<button data-label="tiger"><svg data-decor></svg></button>')).toEqual([]);
    });

    it.each([
        // Code, addresses and anything else a drawing can hold
        ['<svg onload="alert(1)" data-decor></svg>', 'onload (svg)'],
        ['<svg data-decor><path onclick="alert(1)"/></svg>', 'onclick (path)'],
        ['<svg data-decor><script>alert(1)</script></svg>', 'script'],
        ['<svg data-decor><a href="javascript:alert(1)"></a></svg>', 'a'],
        ['<svg data-decor><use href="#x"/></svg>', 'use'],
        ['<svg data-decor><image href="https://example.com/a.png"/></svg>', 'image'],
        ['<svg data-decor><animate attributeName="d"/></svg>', 'animate'],
        ['<svg data-decor><foreignObject><iframe></iframe></foreignObject></svg>', 'foreignobject'],
        ['<svg data-decor><button></button></svg>', 'button'],
        ['<svg data-decor href="https://example.com"></svg>', 'href (svg)'],
        ['<svg data-decor xlink:href="#x"></svg>', 'xlink:href (svg)'],
        ['<svg data-decor aria-label="Hello"></svg>', 'aria-label (svg)'],
        ['<svg data-decor><path view-box="0 0 1 1"/></svg>', 'view-box (path)'],
        ['<svg data-decor><path fill="url(#a)"/></svg>', 'fill="url(#a)"'],
        ['<svg data-decor><path fill="URL(https"/></svg>', 'fill="URL(https"'],
        ['<svg data-decor><path fill="javascript:alert(1)"/></svg>', 'fill="javascript:alert(1)"'],
        ['<svg data-decor><path d="M0 0;"/></svg>', 'd="M0 0;"'],
        ['<svg data-decor><path fill="\\75rl(a)"/></svg>', 'fill="\\75rl(a)"'],
        // A shape outside a drawing shows nothing
        ['<path d="M0 0"></path>', 'path'],
        ['<div><circle r="4"></circle></div>', 'circle'],
        // An event's text or photo can't stand in a drawing
        ['<svg data-decor data-text="heading"></svg>', 'data-text (svg)'],
        ['<svg data-decor><g data-app="extras"></g></svg>', 'data-app (g)'],
        ['<svg data-decor><g data-photo="photo"></g></svg>', 'data-photo (g)'],
        ['<svg data-decor><g data-each="people"></g></svg>', 'data-each (g)'],
    ])('refuses %s', async (inside, detail) => {
        expect(await problemsOf(inside)).toContainEqual(['drawing', detail]);
    });

    it('refuses a value of more than 4,000 signs', async () => {
        const path = (length: number) => `<svg data-decor><path d="${'M'.repeat(length)}"/></svg>`;
        expect(await problemsOf(path(4000))).toEqual([]);
        expect(await problemsOf(path(4001))).toEqual([['tooBig', `d="${'M'.repeat(80)}" (path)`]]);
        // A sign that can't stand in it is said too.
        expect(await problemsOf(`<svg data-decor><path d="${';'.repeat(4001)}"/></svg>`)).toEqual([
            ['tooBig', `d="${';'.repeat(80)}" (path)`],
            ['drawing', `d="${';'.repeat(80)}"`],
        ]);
    });

    // In a style vw is the invitation's width. Here it would stay the window's.
    it('refuses sizes that follow the app’s page or the window', async () => {
        const drawing = (width: string) => `<svg width="${width}" data-decor></svg>`;
        for (const unit of ['rem', 'vw', 'svh', 'DVH', 'vmin', 'cqh'])
            expect(await problemsOf(drawing(`1.5${unit}`))).toEqual([['unit', `1.5${unit}`]]);
        expect(await problemsOf('<svg data-decor><path stroke-dasharray="4 1e2rem" d="M0 0"/></svg>')).toEqual([['unit', '1e2rem']]);
        for (const width of ['24', '24px', '2em', '50%', '210mm', '1e2']) expect(await problemsOf(drawing(width))).toEqual([]);
        expect(await problemsOf('<svg fill="#1a2b3c" data-decor><path d="M1 2v3h4"/></svg>')).toEqual([]);
    });

    it('refuses loose words in it', async () => {
        expect(await problemsOf('<svg data-decor>Hello</svg>')).toEqual([['looseText', 'Hello']]);
    });
});
