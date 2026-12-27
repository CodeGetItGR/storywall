import { describe, expect, it } from 'vitest';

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
        // These would leave the invitation, or win over what the host chose.
        ['position', 'fixed'],
        ['position', 'sticky'],
        ['position', 'var(--where)'],
        ['color', 'red !important'],
        ['color', 'red ! IMPORTANT'],
    ])('refuses the style %s: %s', (property, value) => {
        expect(takesStyle(property, value)).toBe(false);
    });

    // A designer's class always starts with dz-, so none of them can be the app's own dz_frame or a mark's dz_text.
    it('takes a mark’s class and refuses the others only the app gives', () => {
        expect(takesSection({ tag: 'div', classes: ['dz-frame', 'dz_text-name', 'dz_on-tap'] })).toBe(true);
        expect(takesSection({ tag: 'div', classes: ['dz_frame'] })).toBe(false);
    });

    it.each([
        ['content', '"/*("'],
        ['content', '"\'"'],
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
    ])('takes the selector %s', (selector) => {
        expect(takesSelector(selector)).toBe(true);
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

    // React throws on a <br> or an <img> with something in it.
    it.each<DesignNode>([
        { tag: 'img', marks: { text: 'heading' } },
        { tag: 'br', marks: { text: 'heading' } },
        { tag: 'img', marks: { each: 'people' } },
        { tag: 'br', children: [{ tag: 'b' }] },
    ])('refuses an element that can’t hold anything with something in it: %j', (node) => {
        expect(takesSection({ tag: 'section', children: [node] })).toBe(false);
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
    const file = { ...pack, pictures: { 'img/a.webp': words } };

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
