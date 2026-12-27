import { describe, expect, it } from 'vitest';

import { type DesignPack, designPackSchema } from '@/lib/designs/format';

const words = { el: 'Λέξη', en: 'Word' };
const pack: DesignPack = {
    format: 1,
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

describe('designPackSchema', () => {
    it('takes a pack the compiler could make', () => {
        expect(takes({})).toBe(true);
    });

    it.each([
        ['color', 'red}body{display:none'],
        ['color', 'red</style><script>'],
        ['background', 'url(https://example.com)'],
        ['background', 'u\\72l(https://example.com)'],
        ['color;x', 'red'],
    ])('refuses the style %s: %s', (property, value) => {
        expect(takes({ rules: [{ selector: '.dz-a', style: [[property, value]] }] })).toBe(false);
    });

    it.each(['body', '.dz-a, body', '*', '.dz-a{}body'])('refuses the selector %s', (selector) => {
        expect(takes({ rules: [{ selector, style: [['color', 'red']] }] })).toBe(false);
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
