import { lexer } from 'css-tree';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import type { DrawingAttribute } from '@/lib/designs/contract';
import { designFileSchema, type DesignNode, type DesignPack, designPackSchema } from '@/lib/designs/format';

const words = { el: 'Λέξη', en: 'Word' };
const pack: DesignPack = {
    format: 1,
    id: '0123456789',
    name: 'Small',
    fonts: { title: 'Playpen Sans', body: 'Playpen Sans' },
    colors: { text: '#111111', primary: '#222222', secondary: '#333333', buttonBg: '#444444', buttonText: '#ffffff', page: '#eeeeee' },
    texts: { godparents: { heading: words } },
    labels: {},
    pictures: { 'p-00112233445566778899': { number: 1, width: 100, height: 200, alt: words } },
    sections: { godparents: { tag: 'section', classes: ['dz-sheet'], children: [{ tag: 'h2', marks: { text: 'heading' } }] } },
    rules: [{ selector: '.dz-sheet, h2:where(.dz)', style: [['background', 'var(--p1) center/cover']] }],
    movements: [{ name: 'dz-nod', steps: [{ at: 'from', style: [['rotate', '1deg']] }] }],
};
const takes = (change: object) => designPackSchema.safeParse({ ...pack, ...change }).success;
const takesSelector = (selector: string) => takes({ rules: [{ selector, style: [['color', 'red']] }] });
const takesStyle = (property: string, value: string) => takes({ rules: [{ selector: '.dz-a', style: [[property, value]] }] });
const takesSection = (godparents: DesignNode) => takes({ sections: { godparents } });

function nested(depth: number): DesignNode {
    let node: DesignNode = { tag: 'div' };
    for (let index = 1; index < depth; index += 1) node = { tag: 'div', children: [node] };
    return node;
}
// A section with this many elements in all, itself included.
const wide = (count: number): DesignNode => ({
    tag: 'section',
    children: Array.from({ length: (count - 1) / 10 }, () => ({ tag: 'ul', children: Array.from({ length: 9 }, () => ({ tag: 'li' })) })),
});

describe('designPackSchema', () => {
    it('takes a pack the compiler could make', () => {
        expect(takes({})).toBe(true);
    });

    // It becomes a class name in the page's styles.
    it.each(['', '012345678', '01234567890', '01234 6789', 'x){}body{}'])('refuses the id "%s"', (id) => {
        expect(takes({ id })).toBe(false);
    });

    it.each([
        ['color', 'red}body{display:none'],
        ['color', 'red</style><script>'],
        ['background', 'url(https://example.com)'],
        ['background', 'u\\72l(https://example.com)'],
        ['color;x', 'red'],
        // Left open, these would swallow the rules after them.
        ['color', 'red/*'],
        ['width', 'calc('],
        ['width', 'calc(1px])'],
        ['content', '"'],
        ['content', '"\n"'],
        // Only the few signs that can't stand there as they are.
        ['content', '"\\22 "'],
        ['content', '"\\3e"'],
        // These would leave the invitation, or win over what the host chose.
        ['position', 'fixed'],
        ['position', 'sticky'],
        ['position', 'var(--where)'],
        ['color', 'red !important'],
        ['color', 'red ! IMPORTANT'],
    ])('refuses the style %s: %s', (property, value) => {
        expect(takesStyle(property, value)).toBe(false);
    });

    // React writes a style's name on the browser's own object, which has these names too. "css-text" would set any style,
    // position: fixed among them, and most of the others stop the page.
    it.each([
        ...['css-text', 'css-rules', 'length', 'parent-rule', 'item', 'set-property', 'get-property-value', 'remove-property'],
        ...['has-own-property', 'is-prototype-of', 'property-is-enumerable', 'to-string', 'to-locale-string', 'value-of'],
    ])('refuses the style %s, which is none', (property) => {
        expect(takesStyle(property, '1px')).toBe(false);
    });

    it('takes the name of every style there is', () => {
        // A drawing's x, y, r and d have one letter, and a style of a scrollbar in old Windows has a digit.
        const names = Object.keys((lexer as unknown as { properties: object }).properties).filter(
            (name) => /^[a-z-]{2,}$/.test(name) && name !== '--*',
        );
        expect(names.length).toBeGreaterThan(600);
        expect(names.filter((name) => !takesStyle(name, name === 'position' ? 'static' : 'inherit'))).toEqual([]);
    });

    // A designer's class always starts with dz-, so none of them can be the app's own dz_frame or a mark's dz_text.
    it('takes a mark’s class and refuses the others only the app gives', () => {
        expect(takesSection({ tag: 'div', classes: ['dz-frame', 'dz_text-name', 'dz_on-tap'] })).toBe(true);
        expect(takesSection({ tag: 'div', classes: ['dz_frame'] })).toBe(false);
    });

    it.each([
        ['content', '"/*("'],
        ['content', '"\'"'],
        ['content', '"\\3e  \\7b "'],
        ['width', 'calc((1px + 2px)*2)'],
        ['grid-template-columns', '[start] 1fr [end]'],
        ['position', 'absolute'],
    ])('takes the style %s: %s', (property, value) => {
        expect(takesStyle(property, value)).toBe(true);
    });

    it.each([
        'body',
        '.dz-a, body',
        '*',
        '.dz-a{}body',
        'body,.dz-a',
        'nav:not(.dz-x)',
        'nav:not(:where(.dz))',
        'body:has(.dz_root)',
        '.dz_root ~ *',
        '.dz-a button',
        '.dz-a>button',
        '.dz-a\tbutton',
        '.dz-a .smd-invitation button',
        // A bracket inside a quoted text isn't a bracket.
        '.dz-a[data-play="["],nav,.dz-b[data-play="]"]',
        // The design's frame is written before each: these would be about what stands beside it, such as another design.
        '~ .dz_frame',
        '+ .dz-a',
        '> .dz-a',
        '.dz-a, ~ .dz-b',
        // The app's parts, but not only those inside the design, or by a name that is none.
        '[data-part="form"]',
        'form:where(.dz_part *)',
        '.dz-a .rsvp-form:where(.dz_part *)',
        '[data-part="map"]:where(.dz_part *)',
        '[data-part="form"] *:where(.dz_part *)',
        '[data-part="form"]::before:where(.dz_part *)',
        '[data-part="form"]:where(.dz_part *) input',
        '~ [data-part="form"]:where(.dz_part *)',
        '.dz-a[data-play="] [data-part="form"]:where(.dz_part *)',
    ])('refuses the selector %s', (selector) => {
        expect(takesSelector(selector)).toBe(false);
    });

    it.each([
        '.dz_root',
        'div:where(.dz_root) .dz-card',
        ':where(.dz)::before',
        '.dz-card > .dz-name::before',
        '#dz-a + *:where(.dz)',
        '.dz_text-name:where(.dz)',
        '.dz-tiger[data-play="jump"] .dz-head',
        '.dz-ring:has(> .dz-tiger[data-play="jump"])',
        '.dz-card:nth-child(2n+1):not(.dz-big)',
        '.dz-a:is(.dz-b,h2:where(.dz)), .dz-c',
        '[data-part="form"]:where(.dz_part *)',
        '.dz-a > [data-part="choice"][data-selected]:hover:where(.dz_part *), [data-part="link"]:where(.dz_part *)',
    ])('takes the selector %s', (selector) => {
        expect(takesSelector(selector)).toBe(true);
    });

    // Only such a rule is written stronger than the app's own, and only with what is about its look.
    it('takes a rule for the app’s parts alone, with their styles alone', () => {
        const part = '[data-part="form"]:where(.dz_part *)';
        const takesRule = (selector: string, property: string) => takes({ rules: [{ selector, style: [[property, 'inherit']] }] });
        expect(takesRule(part, 'color')).toBe(true);
        expect(takesRule(part, 'display')).toBe(false);
        expect(takesRule(part, '--red')).toBe(false);
        expect(takesRule(`.dz-a, ${part}`, 'color')).toBe(false);
        expect(takesRule('.dz-a', 'display')).toBe(true);
    });

    it('refuses a width left open', () => {
        const rule = { selector: '.dz-a', style: [['color', 'red']] };
        expect(takes({ rules: [{ ...rule, width: '(min-width:600px)' }] })).toBe(true);
        expect(takes({ rules: [{ ...rule, width: '(min-width:600px' }] })).toBe(false);
    });

    it('takes 2,000 elements and no more, however they are nested', () => {
        expect(takes({ sections: { parents: wide(1991), godparents: nested(9) } })).toBe(true);
        expect(takesSection(wide(2001))).toBe(false);
        expect(takes({ sections: { parents: wide(1001), godparents: wide(1001) } })).toBe(false);
        expect(takesSection(nested(100))).toBe(true);
        expect(takesSection(nested(101))).toBe(false);
        expect(takesSection(nested(5000))).toBe(false);
    });

    // An iPhone never finishes the first two.
    it.each([
        ['grid-template-columns', 'repeat(1000000,minmax(auto,1fr))'],
        ['grid-column', '1/1000000'],
        ['grid-row', '1/span calc(1e6)'],
        ['grid-area', '1/1/-9999/2'],
        ['grid-template-rows', 'repeat(1000,calc(1*var(--dz-vh)))'],
        ['grid-row', '1/span calc(1000+1*var(--dz-vh))'],
        ['grid-row', '1e+6'],
        ['grid-row', 'calc(10*10*10*10*10)'],
        ['grid-row', 'calc(1/0.00001)'],
        ['grid-row', 'calc(50000px/1px)'],
        ['grid-row', 'calc(tan(89.9999deg))'],
        ['grid-row', 'calc(-infinity)'],
        ['grid-row', 'calc(var(--i)*var(--i)*var(--i))'],
        ['grid-row', 'calc((1 + (2*(3 + 97)))*1)'],
        ['grid-row', 'calc(1/(var(--i) - 1))'],
        ['grid-row', 'calc(0 - 200)'],
        ['grid-row', 'abs(-200)'],
        ['grid-row', 'min(3,200)'],
        ['grid-row', 'calc(1000*var(--x))'],
    ])('refuses the grid %s: %s', (property, value) => {
        expect(takesStyle(property, value)).toBe(false);
    });

    it.each([
        ['grid-template-columns', '[row-200] repeat(12,minmax(0,1fr)) 240px'],
        ['grid-template-columns', 'repeat(auto-fit,minmax(145px,1fr))'],
        ['grid-template-columns', 'repeat(var(--count),1fr)'],
        ['grid-template-areas', '"area1000 area2000"'],
        ['grid-template-columns', '[a] 1fr [b] 1fr'],
        // What the compiler makes of 70svh and 60svh: heights, not lines.
        ['grid-template-rows', 'minmax(calc(70*var(--dz-vh)),auto) calc(60*var(--dz-vh))'],
        ['grid-template-rows', 'calc(calc(100*var(--dz-vh)) - 80px) minmax(calc(40.5*var(--dz-vh)),auto)'],
        ['grid-column', '1/-1'],
        ['grid-column', 'span calc(12/var(--count))'],
        ['grid-row', 'calc(var(--i)*24)'],
        ['grid-template-columns', 'repeat(12,calc(100%/12)) minmax(0,calc(infinity*1px))'],
        ['grid-template-columns', 'repeat(var(--count),calc(100%/var(--count)))'],
        ['grid-template-columns', 'repeat(3,calc(100%/var(--cols,3)))'],
        ['grid-template-columns', 'repeat(calc(var(--count) + 1),calc((100% - 24px)/(var(--count) + 1)))'],
        ['grid-row', 'calc(60 - 50)'],
        ['grid-row', '1/span 100'],
        ['z-index', '9999'],
        ['width', '9999px'],
    ])('takes the style %s: %s', (property, value) => {
        expect(takesStyle(property, value)).toBe(true);
    });

    it('counts the lines of a grid that come through a variable, wherever it is set and used', () => {
        const rule = (...style: [string, string][]) => ({ selector: '.dz-a', style });
        const row: [string, string] = ['grid-row', 'var(--n)'];
        const takesRow = (n: string) => takes({ rules: [rule(row), rule(['--n', n])] });
        for (const n of ['3', '2/span 4', 'calc(var(--i)*2 + 1)', '24px', 'gold']) expect(takesRow(n)).toBe(true);
        for (const n of ['100000', '1/span 100000', 'calc(100*100)', 'calc(var(--n)*2)']) expect(takesRow(n)).toBe(false);
        // Without calc() a variable is only its text: twice this one is a thousand less two thousand.
        const twice: [string, string] = ['grid-row', 'calc(var(--n)*2)'];
        expect(takes({ rules: [rule(twice, ['--n', '1000 - 1000'])] })).toBe(false);
        expect(takes({ rules: [rule(twice, ['--n', 'calc(1000 - 1000)'])] })).toBe(true);
        // Set in one place and fine there, and too much in another.
        expect(takes({ rules: [rule(row, ['--n', '3']), rule(['--n', '100000'])] })).toBe(false);
        // On the elements themselves, and in a movement.
        const drawn = (style: [string, string][]): DesignNode => ({ tag: 'section', children: [{ tag: 'i', style }] });
        expect(takesSection(drawn([row, ['--n', '100000']]))).toBe(false);
        expect(takesSection(drawn([row, ['--n', '3']]))).toBe(true);
        const steps = [{ at: 'to', style: [['--n', '100000']] }];
        expect(takes({ rules: [rule(row)], movements: [{ name: 'dz-nod', steps }] })).toBe(false);
        // One behind the other, two hundred times.
        const chain = (last: string) => Array.from({ length: 200 }, (_, at): [string, string] => [`--n${at}`, at ? `var(--n${at - 1})` : last]);
        const takesEnd = (last: string) => takes({ rules: [rule(['grid-row', 'var(--n199)']), rule(...chain(last))] });
        expect([takesEnd('3'), takesEnd('300')]).toEqual([true, false]);
        // The same number is fine where it is no line.
        expect(takes({ rules: [rule(['--n', '100000'], ['z-index', 'var(--n)'])] })).toBe(true);
    });

    // The browser writes a variable out wherever it is used, and here ten times as much for every one of them.
    it('refuses variables that come to too much text, and takes the usual ones', () => {
        const uses = (style: [string, string][], count = 100) =>
            takes({ rules: [{ selector: '.dz_root', style }, ...Array(count).fill({ selector: '.dz-a', style: [['--b', 'var(--a4)']] })] });
        const ten = (name: string) => Array(10).fill(`var(${name})`).join(' ');
        const chain: [string, string][] = [1, 2, 3, 4].map((step) => [`--a${step}`, ten(`--a${step - 1}`)]);
        expect(uses([['--a0', 'x'], ...chain])).toBe(false);
        // Written the other way round, and on the elements themselves.
        expect(uses([...chain, ['--a0', 'x']])).toBe(false);
        const style: [string, string][] = [['--a0', 'x'], ...chain, ['color', ten('--a4')]];
        expect(takesSection({ tag: 'section', children: [{ tag: 'i', style }] })).toBe(false);
        // In a movement.
        expect(takes({ rules: [{ selector: '.dz_root', style: style.slice(0, 3) }] })).toBe(true);
        const steps = Array(90).fill({ at: 'to', style: Array(40).fill(['color', 'var(--a2)']) });
        expect(takes({ rules: [{ selector: '.dz_root', style: style.slice(0, 3) }], movements: [{ name: 'dz-nod', steps }] })).toBe(false);
        // Each inside the other, over and over: every element would double what the one around it has.
        expect(
            uses([
                ['--a4', 'var(--c) var(--c)'],
                ['--c', 'var(--a4) var(--a4)'],
            ]),
        ).toBe(false);

        // A chain longer than any number of rounds that was guessed: every sixth holds the one before it twice.
        const long = Array.from({ length: 190 }, (_, at): [string, string] => [
            `--v${at}`,
            at === 0
                ? '1px 1px'
                : Array(at % 6 ? 1 : 2)
                      .fill(`var(--v${at - 1})`)
                      .join(' '),
        ]);
        expect(uses(long, 0)).toBe(false);
        expect(uses(long.toReversed(), 0)).toBe(false);
        // A circle in which only one holds two, so it takes a while to double.
        const circle = Array.from({ length: 30 }, (_, at): [string, string] => [`--v${at}`, `var(--v${(at + 1) % 30})${at ? '' : ' var(--v1)'}`]);
        expect(uses(circle, 0)).toBe(false);
        expect(uses(circle.toReversed(), 0)).toBe(false);
        // Each used once, and far more of them than the twenty rounds there used to be.
        expect(uses(long.filter((_, at) => at % 6).toReversed(), 0)).toBe(true);

        // A shadow of many layers, on many rules.
        const shadow = Array(5).fill('0 12px 24px -8px rgba(74,42,34,.18)').join();
        expect(uses([['--a4', shadow]], 1400)).toBe(true);
        expect(
            uses(
                [
                    ['--a4', '0 2px 8px rgba(0,0,0,.2),0 0 1px var(--c)'],
                    ['--c', 'var(--c,#4a2a22)'],
                ],
                800,
            ),
        ).toBe(true);
        expect(
            uses([
                ['--a4', 'var(--c)'],
                ['--c', 'calc(var(--a4)*2)'],
            ]),
        ).toBe(true);
    });

    it('takes one list beside another, and none inside another', () => {
        const list = (inside: DesignNode[]): DesignNode => ({
            tag: 'div',
            marks: { each: 'people' },
            children: [{ tag: 'p', marks: { item: '' }, children: inside }],
        });
        expect(takesSection({ tag: 'section', children: [list([]), list([])] })).toBe(true);
        expect(takesSection({ tag: 'section', children: [list([{ tag: 'i', children: [list([])] }])] })).toBe(false);
    });

    it('takes a game with its seconds, and none inside another', () => {
        const game = (inside: DesignNode[], seconds = '20'): DesignNode => ({
            tag: 'div',
            marks: { game: 'tap', seconds },
            classes: ['dz_game-tap', `dz_seconds-${seconds}`],
            children: [{ tag: 'button', marks: { item: '' }, children: inside }],
        });
        expect(takesSection(game([]))).toBe(true);
        expect(takesSection(game([game([])]))).toBe(false);
        for (const seconds of ['4', '61', '020', '-9', 'ten', '']) expect(takesSection(game([], seconds))).toBe(false);
        expect(takesSection({ tag: 'div', marks: { text: '20' } })).toBe(false);
    });

    describe('drawings', () => {
        const drawing = (inside: DesignNode, draw?: DesignNode['draw']): DesignNode => ({
            tag: 'section',
            children: [{ tag: 'svg', draw, children: [inside] }],
        });

        it('takes shapes in an <svg>', () => {
            const path: DesignNode = { tag: 'path', draw: { d: 'M38 12Q60 90 124 128', strokeWidth: '2', fill: '#7a4a36' } };
            expect(takesSection(drawing({ tag: 'g', children: [path] }, { viewBox: '0 0 132 150' }))).toBe(true);
            expect(takesSection(drawing({ tag: 'svg', children: [path] }))).toBe(true);
        });

        it.each<[string, DesignNode]>([
            ['a shape outside one', { tag: 'section', children: [{ tag: 'path' }] }],
            ['anything else inside one', drawing({ tag: 'div' })],
            ['something else in a shape', drawing({ tag: 'g', children: [{ tag: 'img' }] })],
            ['a text in a shape', drawing({ tag: 'path', marks: { text: 'heading' } })],
            ['a part of the app’s in an <svg>', { tag: 'section', children: [{ tag: 'svg', marks: { app: 'extras' } }] }],
            ['a drawing’s attributes on another element', { tag: 'section', draw: { width: '9' } }],
        ])('refuses %s', (_, node) => {
            expect(takesSection(node)).toBe(false);
        });

        it.each<[DrawingAttribute, string]>([
            ['fill', 'url(#a)'],
            ['fill', 'URL(a)'],
            ['fill', 'javascript:alert(1)'],
            ['d', 'M0 0"'],
            ['d', '<b>'],
            ['d', 'M'.repeat(4001)],
        ])('refuses the attribute %s="%s"', (name, value) => {
            expect(takesSection(drawing({ tag: 'path', draw: { [name]: value } }))).toBe(false);
        });

        it('refuses an attribute it doesn’t know, by whichever name', () => {
            for (const name of ['onLoad', 'href', 'stroke-width', 'dangerouslySetInnerHTML', 'style', 'className'])
                expect(takesSection(drawing({ tag: 'path', draw: { [name]: '1' } as DesignNode['draw'] }))).toBe(false);
        });

        // The browser writes these out too.
        it('counts the variables in its attributes', () => {
            const ten = (name: string) => Array(10).fill(`var(${name})`).join(' ');
            const style: [string, string][] = [1, 2].map((step) => [`--a${step}`, ten(`--a${step - 1}`)]);
            const sections = (fill: string) => ({ godparents: drawing({ tag: 'path', draw: { fill } }) });
            const rules = [{ selector: '.dz_root', style: [['--a0', 'x'], ...style] }];
            expect(takes({ rules, sections: sections('var(--a1)') })).toBe(true);
            expect(takes({ rules, sections: sections(ten('--a2')) })).toBe(false);
        });
    });

    // React throws on a <br> or an <img> with something in it.
    it.each<DesignNode>([
        { tag: 'img', marks: { photo: 'photo' } },
        { tag: 'br', marks: { app: 'extras' } },
        { tag: 'img', marks: { text: 'heading' } },
        { tag: 'br', marks: { text: 'heading' } },
        { tag: 'img', marks: { each: 'people' } },
        { tag: 'img', marks: { game: 'tap' } },
        { tag: 'br', children: [{ tag: 'b' }] },
    ])('refuses an element that can’t hold anything with something in it: %j', (node) => {
        expect(takesSection({ tag: 'section', children: [node] })).toBe(false);
    });

    // The server gets the pattern as JSON Schema, which leaves out what stands after it, such as "i".
    it('takes a colour in capitals, on the server too', () => {
        expect(takes({ colors: { ...pack.colors, primary: '#C43A2C' } })).toBe(true);
        const { pattern } = z.toJSONSchema(designPackSchema.shape.colors.shape.primary);
        expect('#C43A2C').toMatch(new RegExp(pattern!));
    });

    describe('the opening', () => {
        const [curtain] = Object.keys(pack.pictures);
        const takesOpening = (opening: object) => takes({ opening });

        it('takes a curtain, with or without its trim and its line', () => {
            expect(takesOpening({ id: 'curtain', pictures: { curtain } })).toBe(true);
            expect(takesOpening({ id: 'curtain', pictures: { curtain, trim: curtain }, text: words })).toBe(true);
        });

        it.each([
            ['of another kind', { id: 'doors', pictures: { curtain } }],
            ['without its picture', { id: 'curtain', pictures: { trim: curtain } }],
            ['with a picture the pack doesn’t have', { id: 'curtain', pictures: { curtain: 'p-99999999999999999999' } }],
            ['with a trim the pack doesn’t have', { id: 'curtain', pictures: { curtain, trim: 'p-99999999999999999999' } }],
            ['with an address', { id: 'curtain', pictures: { curtain: 'https://example.com/a.webp' } }],
            ['with a line of spaces', { id: 'curtain', pictures: { curtain }, text: { el: ' ', en: ' ' } }],
            ['with something else', { id: 'curtain', pictures: { curtain }, script: 'alert(1)' }],
        ])('refuses one %s', (_, opening) => {
            expect(takesOpening(opening)).toBe(false);
        });
    });

    it('refuses a picture described with spaces', () => {
        expect(takes({ pictures: { 'p-00112233445566778899': { number: 1, width: 100, height: 200, alt: { el: 'Λέξη', en: ' ' } } } })).toBe(false);
    });

    it.each([
        ['an element that isn’t allowed', { sections: { godparents: { tag: 'script' } } }],
        ['a mark it doesn’t know', { sections: { godparents: { tag: 'div', marks: { fly: 'up' } } } }],
        ['raw HTML', { sections: { godparents: { tag: 'div', html: '<b>' } } }],
        ['a newer format', { format: 2 }],
        ['a field it doesn’t know', { script: 'alert(1)' }],
    ])('refuses %s', (_, change) => {
        expect(takes(change)).toBe(false);
    });
});

describe('designFileSchema', () => {
    const file = { ...pack, eventTypes: ['BAPTISM'], pictures: { 'img/a.webp': words } };

    it('takes what a designer writes', () => {
        expect(designFileSchema.safeParse(file).success).toBe(true);
    });

    it.each([
        ['a heading', { texts: { godparents: { heading: { el: 'Λέξη', en: ' ' } } } }],
        ['a picture’s description', { pictures: { 'img/a.webp': { el: ' ', en: ' ' } } }],
    ])('refuses %s made of spaces', (_, change) => {
        expect(designFileSchema.safeParse({ ...file, ...change }).success).toBe(false);
    });
});
