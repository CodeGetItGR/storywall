import { describe, expect, it } from 'vitest';

import { problemList } from '@/lib/designs/compile/problems';
import { movementNames, readInlineStyle, readStyles } from '@/lib/designs/compile/styles';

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

describe('styles', () => {
    it.each([
        ['width: 50vw', 'width', '50cqw'],
        ['min-height: 100vh', 'min-height', 'calc(100*var(--dz-vh))'],
        ['font-size: clamp(34px, 8.4vw, 52px)', 'font-size', 'clamp(34px,8.4cqw,52px)'],
        ['background: url(img/a.webp) center / cover', 'background', 'var(--p1) center/cover'],
        ['--sheet: url("img/a.webp")', '--sheet', 'var(--p1)'],
        ['font: 17px/1.55 var(--body-font)', 'font', '17px/1.55 var(--body-font)'],
        ['content: ""', 'content', '""'],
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

    it('names movements as the design’s own', () => {
        const { rules, movements } = read('@keyframes nod { from { rotate: 1deg } to { rotate: 2deg } } .a { animation: nod 1s, other 2s }');
        expect(movements.map(({ name }) => name)).toEqual(['dz-nod']);
        expect(rules[0].style).toEqual([['animation', 'dz-nod 1s,other 2s']]);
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
        ['.a { content: attr(class) }', 'value', 'attr()'],
        ['.a { container-type: size }', 'property', 'container-type'],
        ['.a { --p1: red }', 'property', '--p1'],
        ['.a { --dz-vh: 9px }', 'property', '--dz-vh'],
        ['.a { .b { color: red } }', 'nested', '.b { color: red }'],
        ['.a { & .b { color: red } }', 'nested', '& .b{color:red}'],
        ['.a { color }', 'cssSyntax', 'color'],
        ['.a::after { content: ">" }', 'value', 'content: ">"'],
        ['.a { color: red; } } .b { color: red }', 'selector', '} .b'],
        ['@import url("https://example.com/a.css");', 'atRule', '@import'],
        ['@font-face { font-family: X; src: url(x.woff2) }', 'atRule', '@font-face'],
        ['@layer x { .a { color: red } }', 'atRule', '@layer'],
        ['@media print { .a { color: red } }', 'atRule', '@media print'],
    ])('refuses %s', (css, code, detail) => {
        expect(problemsOf(css)).toContainEqual([code, detail]);
    });
});

it('reads an element’s own style by the same rules', () => {
    const problems = problemList();
    const reader = { problems, pictures: new Map(), movements: new Set<string>() };
    expect(readInlineStyle('width: 50vw; position: fixed; } body { color: red', reader)).toEqual([['width', '50cqw']]);
    expect(problems.all.map(({ code }) => code)).toEqual(['position', 'nested']);
});
