import { describe, expect, it } from 'vitest';

import { problemList } from '@/lib/designs/compile/problems';
import { movementNames, readInlineStyle, readStyles, rootPictures } from '@/lib/designs/compile/styles';

function read(css: string) {
    const problems = problemList();
    const reader = { problems, pictures: new Map([['img/a.webp', 1]]), movements: movementNames(css) };
    return { ...readStyles(css, reader), problems: problems.all.map(({ code, detail }) => [code, detail]) };
}
const rulesOf = (css: string) => read(css).rules;
const problemsOf = (css: string) => read(css).problems;

describe('selectors', () => {
    it.each([
        ['h2', 'h2:where(.dz)'],
        ['*', '*:where(.dz)'],
        ['.card h2', '.dz-card h2:where(.dz)'],
        ['.card > .name::before', '.dz-card > .dz-name::before'],
        ['::before', ':where(.dz)::before'],
        [':root', '.dz_root'],
        ['body', 'div:where(.dz_root)'],
        ['html body .card', 'div:where(.dz_root) .dz-card'],
        ['[data-text="name"]', '.dz_text-name:where(.dz)'],
        ['.tiger[data-play="jump"] .head', '.dz-tiger[data-play="jump"] .dz-head'],
        ['.ring:has(.tiger[data-play="jump"])', '.dz-ring:has(.dz-tiger[data-play="jump"])'],
        ['.card:nth-child(2n+1):not(.big)', '.dz-card:nth-child(2n+1):not(.dz-big)'],
        ['.card:nth-child(odd of .card, h2)', '.dz-card:nth-child(odd of .dz-card,h2:where(.dz))'],
        ['.a, h2', '.dz-a, h2:where(.dz)'],
        ['.a:is(.b, h2), .c', '.dz-a:is(.dz-b,h2:where(.dz)), .dz-c'],
    ])('%s', (written, compiled) => {
        expect(rulesOf(`${written} { color: red }`)).toEqual([{ selector: compiled, style: [['color', 'red']] }]);
    });

    it.each([
        '.a:host',
        '.a::part(x)',
        '[class^="smd"]',
        '[data-testid="x"]',
        'body.dark',
        '.a:has(body.dark)',
        'h2:nth-last-child(1 of body.dark)',
        '.a:nth-child(1 of :host)',
        '.a || .b',
        '.card body',
        '[data-text="x, body, a"]',
        '.a\\,body',
        'svg|a',
        '.a[data-play="<"]',
    ])('refuses %s', (written) => {
        expect(problemsOf(`${written} { color: red }`).map(([code]) => code)).toContain('selector');
    });
});

describe('the outer element’s pictures', () => {
    it.each([
        ['body', [1]],
        ['body::before', [1]],
        [':root:has(.b)', [1]],
        [':is(html, body)', [1]],
        ['.a, body:not(:hover)::after', [1]],
        ['body .a', []],
        ['.root', []],
        ['.dz_root', []],
    ])('%s', (written, numbers) => {
        expect([...rootPictures(rulesOf(`${written} { background: url(img/a.webp) }`))]).toEqual(numbers);
    });
});

describe('styles', () => {
    it.each([
        ['width: 50vw', 'width', '50cqw'],
        ['min-height: 100vh', 'min-height', 'calc(100*var(--dz-vh))'],
        ['grid-template-rows: minmax(70svh, auto) 60svh', 'grid-template-rows', 'minmax(calc(70*var(--dz-vh)),auto) calc(60*var(--dz-vh))'],
        ['font-size: clamp(34px, 8.4vw, 52px)', 'font-size', 'clamp(34px,8.4cqw,52px)'],
        ['background: url(img/a.webp) center / cover', 'background', 'var(--p1) center/cover'],
        ['--sheet: url("img/a.webp")', '--sheet', 'var(--p1)'],
        ['font: 17px/1.55 var(--body-font)', 'font', '17px/1.55 var(--body-font)'],
        ['content: ""', 'content', '""'],
        ['--star: "★"', '--star', '"★"'],
        ['--shape: path("M0 0h9")', '--shape', 'path("M0 0h9")'],
        ['grid-template-areas: "head side"', 'grid-template-areas', '"head side"'],
        ['font: 700 clamp(17px, 4vw, 20px)/1.5 var(--title-font)', 'font', '700 clamp(17px,4cqw,20px)/1.5 var(--title-font)'],
        ['cursor: pointer', 'cursor', 'pointer'],
    ])('%s', (written, property, value) => {
        expect(rulesOf(`.a { ${written} }`)).toEqual([{ selector: '.dz-a', style: [[property, value]] }]);
    });

    it('keeps when a rule counts', () => {
        const css =
            '@media (min-width: 600px) { .a { color: red } } @media (hover: hover) { .b { color: red } } @media (prefers-reduced-motion: reduce) { .c { color: red } }';
        const style = [['color', 'red']];
        expect(rulesOf(css)).toEqual([
            { selector: '.dz-a', style, width: '(min-width:600px)' },
            { selector: '.dz-b', style, hover: true },
            { selector: '.dz-c', style, still: true },
        ]);
    });

    it.each([
        ['only screen and (min-width: 700px)', { width: '(min-width:700px)' }],
        ['screen and (min-width: 600px) and (max-width: 900px)', { width: '(min-width:600px) and (max-width:900px)' }],
        ['screen and (hover: hover)', { hover: true }],
        ['(600px <= width <= 900px)', { width: '(600px<=width<=900px)' }],
        ['(900px > width)', { width: '(900px>width)' }],
    ])('takes @media %s', (query, when) => {
        const { rules, problems } = read(`@media ${query} { .a { color: red } }`);
        expect(problems).toEqual([]);
        expect(rules).toEqual([{ selector: '.dz-a', style: [['color', 'red']], ...when }]);
    });

    it('names movements as the design’s own', () => {
        const { rules, movements } = read('@keyframes nod { from { rotate: 1deg } to { rotate: 2deg } } .a { animation: nod 1s, other 2s }');
        expect(movements.map(({ name }) => name)).toEqual(['dz-nod']);
        expect(rules[0].style).toEqual([['animation', 'dz-nod 1s,other 2s']]);
    });

    it.each([
        ['--dance: nod', '--dance', 'dz-nod'],
        ['--nod: 2s nod', '--nod', '2s dz-nod'],
        ['-webkit-animation: nod 1s', '-webkit-animation', 'dz-nod 1s'],
        ['-webkit-animation-name: nod', '-webkit-animation-name', 'dz-nod'],
    ])('finds a movement in %s', (written, property, value) => {
        expect(rulesOf(`@keyframes nod { to { rotate: 2deg } } .a { ${written} }`)[0].style).toEqual([[property, value]]);
    });

    it('passes over a semicolon too many', () => {
        const { rules, problems } = read('.a { ; color: red;; ; width: 1px; }');
        expect(rules[0].style).toEqual([
            ['color', 'red'],
            ['width', '1px'],
        ]);
        expect(problems).toEqual([]);
    });

    it.each([
        ['.a { position: fixed }', 'position', 'fixed'],
        ['.a { position: sticky }', 'position', 'sticky'],
        ['.a { position: var(--where) }', 'position', 'var(--where)'],
        ['.a { color: red !important }', 'important', 'color'],
        ['.a { background: url(https://example.com/a.png) }', 'address', 'https://example.com/a.png'],
        ['.a { background: url(data:image/png;base64,AA) }', 'address', 'data:image/png;base64,AA'],
        ['.a { background: image-set("a.png" 1x) }', 'value', 'image-set()'],
        ['.a { width: expression(alert(1)) }', 'value', 'expression()'],
        ['.a { font-family: Arial }', 'font', 'Arial'],
        ['.a { font: 12px Arial }', 'font', '12px Arial'],
        ['.a { content: "Hello" }', 'contentWords', 'Hello'],
        ['.a { font: 12px Arial, var(--body-font) }', 'font', '12px Arial,var(--body-font)'],
        ['.a { font: 17px/1.5 "Playpen Sans", var(--body-font) }', 'font', '17px/1.5"Playpen Sans",var(--body-font)'],
        ['.a { --title-font: Georgia }', 'property', '--title-font'],
        ['.a { --body-font: Georgia }', 'property', '--body-font'],
        ['.a { --w: "Hello" } .a::before { content: var(--w) }', 'contentWords', 'Hello'],
        ['.a { content: var(--w, "Hello") }', 'contentWords', 'Hello'],
        ['.a { quotes: "Hello" "x"; content: open-quote }', 'contentWords', 'Hello'],
        ['.a { list-style: "Act 1" }', 'contentWords', 'Act 1'],
        ['.a { list-style-type: "Act 1" }', 'contentWords', 'Act 1'],
        ['.a { text-emphasis: "x" }', 'contentWords', 'x'],
        ['.a { hyphenate-character: "x" }', 'contentWords', 'x'],
        ['.a { font-size: 1.5rem }', 'unit', '1.5rem'],
        ['.a { margin: 2rlh }', 'unit', '2rlh'],
        ['.a { -webkit-text-fill-color: transparent }', 'property', '-webkit-text-fill-color'],
        ['.a { content: attr(class) }', 'value', 'attr()'],
        ['.a { background: url(img/typo.webp) }', 'pictureMissing', 'img/typo.webp'],
        ['.a { cursor: url(img/a.webp), auto }', 'value', 'cursor: url(img/a.webp),auto'],
        ['.a { cursor: var(--hand) }', 'value', 'cursor: var(--hand)'],
        ['.a { container-type: size }', 'property', 'container-type'],
        ['.a { --p1: red }', 'property', '--p1'],
        ['.a { --dz-vh: 9px }', 'property', '--dz-vh'],
        ['.a { .b { color: red } }', 'nested', '.b { color: red }'],
        ['.a { & .b { color: red } }', 'nested', '& .b{color:red}'],
        ['.a { h2:hover { color: red } }', 'nested', 'h2:hover { color: red }'],
        ['.a { color }', 'cssSyntax', 'color'],
        ['.a::after { content: ">" }', 'value', 'content: ">"'],
        ['.a { color: red; } } .b { color: red }', 'selector', '} .b'],
        ['@import url("https://example.com/a.css");', 'atRule', '@import'],
        ['@font-face { font-family: X; src: url(x.woff2) }', 'atRule', '@font-face'],
        ['@layer x { .a { color: red } }', 'atRule', '@layer'],
        ['@media print { .a { color: red } }', 'atRule', '@media print'],
        ['@media screen { .a { color: red } }', 'atRule', '@media screen'],
        ['@media (min-width: 48rem) { .a { color: red } }', 'unit', '48rem'],
        ['@media (20rem <= width <= 48em) { .a { color: red } }', 'unit', '20rem'],
        ['@media (min-width: 600px;) { .a { color: red } }', 'atRule', '@media (min-width: 600px;)'],
        ['@media (hover: hover) { @keyframes nod { to { rotate: 1deg } } }', 'atRule', '@media { @keyframes nod }'],
        ['@keyframes nod { -10% { rotate: 1deg } }', 'atRule', '@keyframes nod { -10% }'],
        ['@keyframes nod { from { rotate: 1deg } garbage }', 'cssSyntax', 'garbage'],
    ])('refuses %s', (css, code, detail) => {
        expect(problemsOf(css)).toContainEqual([code, detail]);
    });

    it('names a movement or a step that is too long for a pack', () => {
        const step = Array.from({ length: 45 }, (_, index) => `${index}.5%`).join();
        expect(problemsOf(`@keyframes ${'n'.repeat(90)} { to { rotate: 1deg } }`)).toEqual([['atRule', `@keyframes ${'n'.repeat(80)}`]]);
        expect(problemsOf(`@keyframes nod { ${step} { rotate: 1deg } }`)).toEqual([['atRule', `@keyframes nod { ${step.slice(0, 80)} }`]]);
    });

    // The movement for everybody would otherwise be the one for a few.
    it('takes no movement out of an @media', () => {
        const css = '@keyframes nod { to { rotate: 9deg } } @media (prefers-reduced-motion: reduce) { @keyframes nod { to { opacity: 1 } } }';
        expect(read(css).movements).toEqual([{ name: 'dz-nod', steps: [{ at: 'to', style: [['rotate', '9deg']] }] }]);
    });
});

it('reads an element’s own style by the same rules', () => {
    const problems = problemList();
    const reader = { problems, pictures: new Map(), movements: new Set<string>() };
    expect(readInlineStyle('width: 50vw; position: fixed; } body { color: red', reader)).toEqual([['width', '50cqw']]);
    expect(problems.all.map(({ code }) => code)).toEqual(['position', 'nested']);
});

it('reports sums in sums that go too deep in an element’s own style', () => {
    const problems = problemList();
    const reader = { problems, pictures: new Map(), movements: new Set<string>() };
    expect(readInlineStyle(`width: ${'calc('.repeat(3000)}1px${')'.repeat(3000)}`, reader)).toEqual([]);
    expect(problems.all).toEqual([{ code: 'cssSyntax', detail: expect.stringContaining('calc('.repeat(10)) }]);
});
