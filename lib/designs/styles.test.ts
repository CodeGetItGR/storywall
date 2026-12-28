import { readFileSync } from 'node:fs';

import { afterEach, describe, expect, it } from 'vitest';

import { contrastRatio } from '@/lib/contrast';
import { compileDesign } from '@/lib/designs/compile/compileDesign';
import { circusFiles, compileSmall, measure } from '@/lib/designs/compile/testDesign';
import { selectorSchema } from '@/lib/designs/format';
import { designCss, inlineStyle, lookVars, pictureVars, styleOver } from '@/lib/designs/styles';

const cssOf = async (css: string) => designCss({ ...(await compileSmall({ css })).pack!, id: '0a' });

// The design's own frame, which the app writes before each selector
const FRAME_BEFORE = /^(?::where\(\.dz_frame-\w+(?:[.:][^ ]*)?\)|(?:\.dz_frame-\w+)+(?::where\(\.dz_still\))?) (.+)$/;

describe('designCss', () => {
    it('writes a rule for when it counts', async () => {
        expect(await cssOf('.a { color: red }')).toBe(':where(.dz_frame-0a) .dz-a{color:red}');
        expect(await cssOf('@media (min-width: 600px) { .a { color: red } }')).toBe(
            '@container dz (min-width:600px){:where(.dz_frame-0a) .dz-a{color:red}}',
        );
        expect(await cssOf('@media (hover: hover) { .a:hover { color: red } }')).toBe(
            '@media (hover:hover){:where(.dz_frame-0a) .dz-a:hover{color:red}}',
        );
        expect(await cssOf('@media (prefers-reduced-motion: reduce) { .a, .b { color: red } }')).toBe(
            ':where(.dz_frame-0a.dz_still) .dz-a, :where(.dz_frame-0a.dz_still) .dz-b{color:red}',
        );
        expect(await cssOf('@media (prefers-reduced-motion: reduce) { .a:is(.b, .c) { color: red } }')).toBe(
            ':where(.dz_frame-0a.dz_still) .dz-a:is(.dz-b,.dz-c){color:red}',
        );
        expect(await cssOf('@keyframes nod { from { rotate: 1deg } 50%, to { rotate: 2deg } }')).toBe(
            '@keyframes dz-nod_0a{from{rotate:1deg}50%,to{rotate:2deg}}',
        );
    });

    it('keeps every rule and every style, in the order they were written', async () => {
        expect(await cssOf('.b { color: red; margin: 1px } .a { margin: 2px; color: blue }')).toBe(
            ':where(.dz_frame-0a) .dz-b{color:red;margin:1px}\n:where(.dz_frame-0a) .dz-a{margin:2px;color:blue}',
        );
    });

    // The app's own styles get these when they are built, and a design's never go through that.
    it('names a style also as older browsers know it', async () => {
        expect(await cssOf('h2 { color: transparent; background-clip: text } .a { mask: url(img/a.webp) center }')).toBe(
            [
                ':where(.dz_frame-0a) h2:where(.dz){color:transparent;-webkit-background-clip:text;background-clip:text}',
                ':where(.dz_frame-0a) .dz-a{-webkit-mask:var(--p1) center;mask:var(--p1) center}',
            ].join('\n'),
        );
        const rest =
            '.a { text-decoration: underline red; mask-size: 9px; user-select: none; backdrop-filter: blur(2px); box-decoration-break: clone; hyphens: auto }';
        expect((await cssOf(rest)).match(/-webkit-[\w-]+/g)).toEqual([
            '-webkit-text-decoration',
            '-webkit-mask-size',
            '-webkit-user-select',
            '-webkit-backdrop-filter',
            '-webkit-box-decoration-break',
            '-webkit-hyphens',
        ]);
    });

    it('leaves the older name to a designer who wrote it', async () => {
        expect(await cssOf('.a { -webkit-mask: none; color: red; mask: url(img/a.webp) }')).toContain('{-webkit-mask:none;color:red;mask:var(--p1)}');
    });

    // Keyframes have no selector that could tie them to a design, so their names do.
    it('uses its own movements, not the ones of another design on the page', async () => {
        const css = '@keyframes nod { to { rotate: 1deg } } @keyframes pop { to { scale: 2 } }';
        expect(await cssOf(`${css} .a { animation: 1s nod, pop 2s; --dance: nod; color: red }`)).toContain(
            '.dz-a{animation:1s dz-nod_0a,dz-pop_0a 2s;--my-dance:dz-nod_0a;color:red}',
        );
    });

    // Every selector ends on something only a design has, so none can reach the rest of the app.
    it('stays inside the design', async () => {
        const { pack } = await compileDesign(circusFiles(), { measure });
        const lines = designCss(pack!).split('\n');
        const rules = lines.filter((line) => !line.startsWith('@keyframes'));
        const selectors = rules.map((rule) => rule.slice(0, rule.lastIndexOf('{')).replace(/^@[^{]*\{/, ''));
        expect(selectors).toHaveLength(pack!.rules.length);
        const parts = selectors.flatMap((selector) => selector.split(', '));
        const held = parts.map((part) => part.match(FRAME_BEFORE)?.[1] ?? `no frame: ${part}`);
        expect(held.filter((selector) => !selectorSchema.safeParse(selector).success)).toEqual([]);
    });
});

describe('the app’s own parts', () => {
    const FRAME = '.dz_frame-0a.dz_frame-0a.dz_frame-0a';

    it('have rules of their own, stronger than the app’s', async () => {
        expect(await cssOf('.reply [data-part="form"] { color: red }')).toBe(`${FRAME} .dz-reply [data-part="form"]:where(.dz_part *){color:red}`);
        expect(await cssOf('.btn, [data-part="button"] { color: red }')).toBe(
            `:where(.dz_frame-0a) .dz-btn{color:red}\n${FRAME} [data-part="button"]:where(.dz_part *){color:red}`,
        );
        // No stronger with movement off than without it, so the order they were written in still counts.
        expect(await cssOf('@media (prefers-reduced-motion: reduce) { [data-part="link"], [data-part="icon"] { color: red } }')).toBe(
            `${FRAME}:where(.dz_still) [data-part="link"]:where(.dz_part *), ${FRAME}:where(.dz_still) [data-part="icon"]:where(.dz_part *){color:red}`,
        );
    });

    // Of the app's buttons, one that is off may still have the keyboard's focus. It only says that it is off.
    it('are off when they say so, too', async () => {
        const { pack } = await compileSmall({ css: '[data-part="button"]:disabled { color: red }' });
        document.body.innerHTML =
            `<div class="dz_frame dz_frame-${pack!.id}"><div class="dz_part">` +
            '<button data-part="button" disabled></button><button data-part="button" aria-disabled="true"></button>' +
            '<button data-part="button" aria-disabled="false"></button><button data-part="button"></button></div></div>';
        const [selector] = designCss(pack!).split('{');
        const found = [...document.querySelectorAll('button')].map((one) => one.matches(selector));
        document.body.replaceChildren();
        expect(found).toEqual([true, true, false, false]);
    });

    // The app's ring around a field shows with every tap, not only for the keyboard (design.css).
    it('lose the app’s ring where the design draws one', async () => {
        const isGone = async (css: string) => (await cssOf(css)).includes(';--dz-ring:transparent}');
        expect(await isGone('.write [data-part="field"]:focus-visible { color: red; box-shadow: 0 0 0 4px blue }')).toBe(true);
        // With these alone nobody would see where the focus is.
        for (const css of [
            '[data-part="field"] { box-shadow: 0 2px 4px blue }',
            '[data-part="field"], [data-part="field"]:focus-visible { box-shadow: 0 2px 4px blue }',
            '[data-part="field"]:focus-visible { box-shadow: none }',
            '[data-part="field"]:focus-visible { border-color: blue }',
            '.figure:focus-visible { box-shadow: 0 0 0 4px blue }',
        ])
            expect(await isGone(css), css).toBe(false);
        expect(readFileSync('components/designs/design.css', 'utf8')).toContain('var(--dz-ring, ');
    });

    it('measure what the app’s styles set', async () => {
        const css = await cssOf('[data-part="button"] { padding: 2vw 3vh } .a { --gap: 2vw; margin: 2vh }');
        const names = new Set(css.match(/--dz-[\w-]+/g));
        const app = readFileSync('components/designs/design.css', 'utf8');
        expect([...names]).toEqual(['--dz-vw', '--dz-vh']);
        expect([...names].filter((name) => !app.includes(` ${name}: 1`))).toEqual([]);
        // Without it, the width would be worked out again on every element, by the box around that one.
        expect(app).toContain('@property --dz-vw');
    });

    describe('on a page with the reply form', () => {
        afterEach(() => {
            document.head.replaceChildren();
            document.body.replaceChildren();
        });

        it('take the design’s look over the app’s, inside this design only', async () => {
            const css = '[data-part="field"] { padding: 3px 9px } .btn, [data-part="button"] { padding: 5px } .btn { padding: 7px }';
            const { pack } = await compileSmall({ css });
            const form = '<div class="smd-invitation dz_part"><form class="rsvp-form"><input data-part="field"></form></div>';
            document.body.innerHTML =
                `<div class="dz_frame dz_frame-${pack!.id}"><i class="dz dz-btn"></i>${form}</div>` +
                `<div class="dz_frame dz_frame-0123456789">${form}</div>${form}`;
            for (const text of [designCss(pack!), readFileSync('components/saveMyDate/invitation/invitation.css', 'utf8')])
                document.head.appendChild(document.createElement('style')).textContent = text;
            const paddingOf = (element: Element) => getComputedStyle(element).padding;
            expect([...document.querySelectorAll('input')].map(paddingOf)).toEqual(['3px 9px', '11px', '11px']);
            // Beside a part in one list, the design's own element is no stronger than it was alone.
            expect(paddingOf(document.querySelector('.dz-btn')!)).toBe('7px');
        });
    });
});

// The words on the curtain (design.css): the main colour, darkened, on the second one.
describe('the ink on the curtain’s plate', () => {
    const inkOn = (primary: string, secondary: string) =>
        (
            lookVars(
                { colors: { text: '#4a2a22', primary, secondary, buttonBg: '#000000', buttonText: '#ffffff', page: '#ffffff' } },
                '',
                '',
            ) as Record<string, string>
        )['--dz-plate-ink'];

    it('is the designer’s own on the circus’s yellow', () => {
        expect(inkOn('#c43a2c', '#ffd257')).toBe('#8F2A20');
    });

    it.each([
        ['gold on dark green', '#c9a24b', '#3b5249'],
        ['sage on beige', '#8fb3a5', '#e8d9c5'],
        ['a colour on itself', '#808080', '#808080'],
        ['black on black', '#000000', '#000000'],
    ])('can be read: %s', (_, primary, secondary) => {
        expect(contrastRatio(inkOn(primary, secondary), secondary)).toBeGreaterThanOrEqual(4.5);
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
            inlineStyle(
                [
                    ['transform-origin', '50% 0'],
                    ['--ring', 'red'],
                    ['-webkit-mask', 'none'],
                ],
                '0a',
            ),
        ).toEqual({ transformOrigin: '50% 0', '--ring': 'red', WebkitMask: 'none' });
    });

    it('names a style also as older browsers know it, before the usual name', () => {
        const style = inlineStyle(
            [
                ['background-clip', 'text'],
                ['mask', 'none'],
            ],
            '0a',
        );
        expect(Object.keys(style)).toEqual(['WebkitBackgroundClip', 'backgroundClip', 'WebkitMask', 'mask']);
    });

    // React writes them in this order, so a margin written last must also stand last.
    it('puts a style written twice where it was written last', () => {
        const style = inlineStyle(
            [
                ['margin', '1px'],
                ['margin-top', '2px'],
                ['margin', '3px'],
            ],
            '0a',
        );
        expect(Object.entries(style)).toEqual([
            ['marginTop', '2px'],
            ['margin', '3px'],
        ]);
    });

    it('names the design’s own movements', () => {
        expect(
            inlineStyle(
                [
                    ['animation', 'dz-nod 1s'],
                    ['--ring', 'var(--dance,dz-pop)'],
                    ['color', 'red'],
                ],
                '0a',
            ),
        ).toEqual({
            animation: 'dz-nod_0a 1s',
            '--ring': 'var(--dance,dz-pop_0a)',
            color: 'red',
        });
    });
});

describe('styleOver', () => {
    it('puts the one on top last, also after a shorthand', () => {
        const design = { marginTop: '2px', margin: '3px', color: 'red' };
        const style = Object.entries(styleOver(design, { marginTop: '9px' }));
        expect(style.map(([name, value]) => [name, value.trim()])).toEqual([
            ['margin', '3px'],
            ['color', 'red'],
            ['marginTop', '9px'],
        ]);
    });

    // React writes a style again only when its value differs, and a part taken back needs the whole "font" again.
    it.each(['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'marginTop', 'marginBottom'])(
        'gives a whole font and margin another value when %s is chosen',
        (part) => {
            const design = { font: '800 var(--big) serif', margin: 'var(--gap)' };
            const [before, after] = [styleOver(design, {}), styleOver(design, { [part]: '1px' })];
            expect(after.font).not.toBe(before.font);
            expect(after.margin).not.toBe(before.margin);
        },
    );
});
