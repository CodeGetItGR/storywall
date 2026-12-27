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
                        { tag: 'circle', draw: { cx: '50%', cy: '1e2', r: '4', fill: 'var(--red)', fillOpacity: '.5' } },
                    ],
                },
            ],
        });
    });

    it('takes every shape, and every attribute the guide knows', async () => {
        const shapes = ['g', 'path', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'rect'].map((tag) => `<${tag}/>`).join('');
        const attributes =
            'viewBox d points x y x1 y1 x2 y2 cx cy r rx ry width height transform fill stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset stroke-opacity fill-opacity fill-rule opacity preserveAspectRatio'.split(
                ' ',
            );
        expect(await problemsOf(`<svg data-label="tiger">${shapes}<path ${attributes.map((name) => `${name}="1"`).join(' ')}/></svg>`)).toEqual([]);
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
        expect(await problemsOf(path(4001))).toEqual([['drawing', `d="${'M'.repeat(80)}"`]]);
    });

    it('refuses loose words in it', async () => {
        expect(await problemsOf('<svg data-decor>Hello</svg>')).toEqual([['looseText', 'Hello']]);
    });
});
