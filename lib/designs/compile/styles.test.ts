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

const IN_DUST = ':where([data-burst=dust] > *)';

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
        // Where gold specks come after them (Dust), only the design's own elements count from the end.
        ['.card:last-child', `.dz-card:is(:last-child:not(${IN_DUST}),${IN_DUST}:nth-last-child(1 of :where(.dz)))`],
        ['.card:only-child', `.dz-card:is(:only-child:not(${IN_DUST}),${IN_DUST}:first-child:where(:nth-last-child(1 of :where(.dz))))`],
        ['.card:nth-last-child(2n+1)', `.dz-card:is(:nth-last-child(2n+1):not(${IN_DUST}),${IN_DUST}:nth-last-child(2n+1 of :where(.dz)))`],
        ['.card:nth-last-child(1 of .card)', '.dz-card:nth-last-child(1 of .dz-card)'],
        ['.a, h2', '.dz-a, h2:where(.dz)'],
        ['.box[data-open] .lid', '.dz-box[data-open] .dz-lid'],
        ['[data-item="ceremony"][data-now]', '.dz_item-ceremony[data-now]:where(.dz)'],
        ['.wish[data-new]', '.dz-wish[data-new]'],
        ['.name [data-letter]:nth-child(5n + 1)', '.dz-name [data-letter]:nth-child(5n+1):where(.dz)'],
        ['[data-box-inside]', '.dz_box-inside:where(.dz)'],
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
        // The class it makes is the one of data-box-inside.
        '[data-box="inside"]',
    ])('refuses %s', (written) => {
        expect(problemsOf(`${written} { color: red }`).map(([code]) => code)).toContain('selector');
    });
});

describe('styles for the app’s own parts', () => {
    it.each([
        ['[data-part="button"]', '[data-part="button"]:where(.dz_part *)'],
        ['.reply [data-part=form]', '.dz-reply [data-part="form"]:where(.dz_part *)'],
        ['body [data-part="link"]:hover', 'div:where(.dz_root) [data-part="link"]:hover:where(.dz_part *)'],
        ['.reply > [data-part="choice"][data-selected]:active', '.dz-reply > [data-part="choice"][data-selected]:active:where(.dz_part *)'],
        [
            '[data-part="field"]:focus-visible, [data-part="button"]:disabled',
            '[data-part="field"]:focus-visible:where(.dz_part *), [data-part="button"]:disabled:where(.dz_part *)',
        ],
    ])('%s reaches only the app’s parts', (written, compiled) => {
        const { rules, problems } = read(`${written} { color: red }`);
        expect(problems).toEqual([]);
        expect(rules).toEqual([{ selector: compiled, style: [['color', 'red']] }]);
    });

    it.each(['form', 'label', 'field', 'choice', 'button', 'link', 'icon', 'photo', 'message'])('knows the part "%s"', (name) => {
        expect(problemsOf(`[data-part="${name}"] { color: red }`)).toEqual([]);
    });

    it.each([
        ['[data-part="map"]', '[data-part="map"]'],
        ['[data-part]', '[data-part]'],
        ['[data-part^="b"]', '[data-part^="b"]'],
        ['[data-part="button" i]', '[data-part="button"i]'],
        // It would be about something inside the part, or beside it.
        ['[data-part="form"] h2', '[data-part="form"]'],
        ['[data-part="form"] [data-part="field"]', '[data-part="form"]'],
        ['[data-part="button"]::before', '[data-part="button"]::before'],
        ['[data-part="button"]:first-child', '[data-part="button"]:first-child'],
        ['[data-part="choice"][data-selected="yes"]', '[data-part="choice"][data-selected="yes"]'],
        ['[data-part="button"].big', '[data-part="button"].big'],
        ['button[data-part="button"]', 'button[data-part="button"]'],
        ['.a:is([data-part="button"])', '[data-part="button"]'],
        ['.a:has([data-part="button"])', '[data-part="button"]'],
        // Only an answer of the reply is ever chosen.
        ['.a[data-selected]', '[data-selected]'],
    ])('refuses %s', (written, detail) => {
        expect(problemsOf(`${written} { color: red }`)).toEqual([['selector', detail]]);
    });

    it('makes two rules of a list with the design’s own elements in it', () => {
        const css = '@media (hover: hover) { .btn, [data-part="button"], h2, [data-part="link"] { color: red } }';
        const style = [['color', 'red']];
        expect(rulesOf(css)).toEqual([
            { selector: '.dz-btn, h2:where(.dz)', style, hover: true },
            { selector: '[data-part="button"]:where(.dz_part *), [data-part="link"]:where(.dz_part *)', style, hover: true },
        ]);
    });

    // A part may stand in a box of the app's own, and cqw would be that box's width there.
    it('measure the invitation, as the design’s own elements do', () => {
        const css = '.btn, [data-part="button"] { font: 700 clamp(16px, 2vw, 24px)/1.4 var(--body-font); padding: 2vw 3cqi; letter-spacing: -.1vw }';
        expect(rulesOf(css).map(({ style }) => Object.fromEntries(style))).toEqual([
            { font: '700 clamp(16px,2cqw,24px)/1.4 var(--body-font)', padding: '2cqw 3cqi', 'letter-spacing': '-.1cqw' },
            {
                font: '700 clamp(16px,calc(2*var(--dz-vw)),24px)/1.4 var(--body-font)',
                padding: 'calc(2*var(--dz-vw)) calc(3*var(--dz-vw))',
                'letter-spacing': 'calc(-.1*var(--dz-vw))',
            },
        ]);
        // A variable may end up on one. Its name may look like a width.
        expect(
            rulesOf(':root { --gap: calc(1px + 5vw) } [data-part="button"] { padding: var(--gap) var(--a2cqw) }').map(({ style }) => style),
        ).toEqual([[['--my-gap', 'calc(1px + calc(5*var(--dz-vw)))']], [['padding', 'var(--my-gap) var(--my-a2cqw)']]]);
    });

    it.each([
        ...['color: red', 'background: red', 'background-color: red', 'border: 1px solid red', 'border-top-left-radius: 9px'],
        ...['box-shadow: 0 0 9px red', 'font: 700 17px/1.5 var(--body-font)', 'font-size: 17px', 'letter-spacing: 1px', 'line-height: 1.4'],
        ...['text-transform: uppercase', 'text-shadow: 0 0 1px red', 'text-decoration: none', 'text-decoration-color: red'],
        ...['padding: 9px', 'padding-inline: 9px'],
    ])('takes %s on a part', (style) => {
        expect(problemsOf(`[data-part="button"] { ${style} }`)).toEqual([]);
    });

    // These could hide a form, move it or cover it.
    it.each([
        ['position', 'absolute'],
        ...[
            ...['width', 'height', 'margin', 'display', 'opacity', 'transform', 'translate', 'z-index', 'visibility', 'filter', 'clip-path'],
            ...['mask', 'animation', 'transition', 'overflow', 'outline', 'pointer-events', 'cursor', 'fontish', 'colors', '--red'],
        ].map((property) => [property, 'inherit']),
    ])('refuses %s: %s on a part', (property, value) => {
        expect(problemsOf(`[data-part="button"] { color: red; ${property}: ${value} }`)).toEqual([
            ['partStyle', `[data-part="button"] { ${property} }`],
        ]);
    });

    it('says so in a list with the design’s own elements too', () => {
        expect(problemsOf('.btn, [data-part="button"] { display: flex; color: red }')).toEqual([
            ['partStyle', '.btn,[data-part="button"] { display }'],
        ]);
    });

    // An opacity is fine everywhere else in the file.
    it('names every rule that is wrong, and no other', () => {
        const css = '.a { opacity: 0.9 } .b [data-part="button"] { opacity: 1 } .c > [data-part="link"]:hover { opacity: 1 }';
        expect(problemsOf(css)).toEqual([
            ['partStyle', '.b [data-part="button"] { opacity }'],
            ['partStyle', '.c>[data-part="link"]:hover { opacity }'],
        ]);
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
        ['--sheet: url("img/a.webp")', '--my-sheet', 'var(--p1)'],
        ['font: 17px/1.55 var(--body-font)', 'font', '17px/1.55 var(--body-font)'],
        ['content: ""', 'content', '""'],
        ['--star: "★"', '--my-star', '"★"'],
        ['--shape: path("M0 0h9")', '--my-shape', 'path("M0 0h9")'],
        // These could end a rule, or the styles themselves.
        ['content: "> < ; @ { }"', 'content', '"\\3e  \\3c  \\3b  \\40  \\7b  \\7d "'],
        ['content: "\\3e"', 'content', '"\\3e "'],
        ['--next: ">"', '--my-next', '"\\3e "'],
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
        ['--dance: nod', '--my-dance', 'dz-nod'],
        ['--nod: 2s nod', '--my-nod', '2s dz-nod'],
        // A quoted name is the same name.
        ['animation: "nod" 1s infinite', 'animation', 'dz-nod 1s infinite'],
        ['animation-name: "nod", "other"', 'animation-name', 'dz-nod,"other"'],
        ['-webkit-animation: nod 1s', '-webkit-animation', 'dz-nod 1s'],
        ['-webkit-animation-name: nod', '-webkit-animation-name', 'dz-nod'],
    ])('finds a movement in %s', (written, property, value) => {
        expect(rulesOf(`@keyframes nod { to { rotate: 2deg } } .a { ${written} }`)[0].style).toEqual([[property, value]]);
    });

    // It stands for the colour or the place too, in a variable or beside the name, and there it must stay as it is.
    it.each(['gold', 'left', 'reverse', 'Linear', 'currentColor'])('refuses a movement called %s', (name) => {
        expect(problemsOf(`@keyframes ${name} { to { rotate: 1deg } }`)).toEqual([['atRule', `@keyframes ${name}`]]);
    });

    // The app has a --card and an --accent of its own, on the page around the design.
    it('gives the design’s variables names the app doesn’t have', () => {
        const css =
            ':root { --card: red } .a { background: var(--card, var(--accent, #c00)); padding: calc(var( --gap )*2); --line: 1px solid var(--card) }';
        expect(rulesOf(css).map(({ style }) => style)).toEqual([
            [['--my-card', 'red']],
            [
                ['background', 'var(--my-card,var(--my-accent,#c00))'],
                ['padding', 'calc(var(--my-gap)*2)'],
                ['--my-line', '1px solid var(--my-card)'],
            ],
        ]);
    });

    it('keeps the names of the variables the app sets or reads', () => {
        const names = ['i', 'count', 'x', 'y', 'time', 'item-color', 'burst-1', 'burst-3', 'burst-count', 'burst-y', 'burst-delay'].map(
            (name) => `--${name}`,
        );
        const [{ style }] = rulesOf(`.a { ${names.map((name) => `${name}: var(${name})`).join(';')} }`);
        expect(style).toEqual(names.map((name) => [name, `var(${name})`]));
        expect(rulesOf('.a { font-family: var(--title-font); color: var(--dz-text) }')[0].style).toEqual([
            ['font-family', 'var(--title-font)'],
            ['color', 'var(--dz-text)'],
        ]);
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
        ['.a::after { content: "\\5c" }', 'value', 'content: "\\\\"'],
        ['.a { grid-row: calc(100*100) }', 'value', 'grid-row: calc(100*100)'],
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
