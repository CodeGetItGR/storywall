import { describe, expect, it } from 'vitest';

import { compileDesign } from '@/lib/designs/compile/compileDesign';
import { circusFiles, compileSmall, guideFiles, measure, PLAIN_SECTION, smallDesign } from '@/lib/designs/compile/testDesign';

const section = (inside: string) => PLAIN_SECTION.replace('</section>', `${inside}</section>`);
const people = (looks: string, after = '') =>
    `<section data-section="godparents"><h2 data-text="heading"></h2><div data-each="people">${looks}</div>${after}</section>`;
const LIST = '<div data-each="people"><p data-item><b data-text="name"></b></p></div>';
const problemsOf = async (design: Parameters<typeof compileSmall>[0]) =>
    (await compileSmall(design)).problems.map(({ code, detail }) => [code, detail]);
const withFile = (path: string, text: string, design?: Parameters<typeof compileSmall>[0]) =>
    new Map(smallDesign(design)).set(path, new Uint8Array(new TextEncoder().encode(text)));

describe('the circus', () => {
    it('compiles without a problem', async () => {
        const { pack, problems, files } = await compileDesign(circusFiles(), { measure });
        expect(problems).toEqual([]);
        expect(Object.keys(pack?.sections ?? {})).toEqual([
            'cover',
            'invitation',
            'countdown',
            'parents',
            'godparents',
            'schedule',
            'places',
            'game',
            'photos',
            'wishes',
            'gift',
            'rsvp',
        ]);
        expect(Object.values(files)).toContain('img/tiger.webp');
        expect(JSON.stringify(pack)).not.toMatch(/url\(|https?:|<|javascript/i);
    });

    it('says in both languages what each of its pictures shows, and draws them all', async () => {
        const files = circusFiles();
        const { pack } = await compileDesign(files, { measure });
        const pictures = Object.values(pack!.pictures);
        expect(pictures).toHaveLength([...files.keys()].filter((path) => path.startsWith('img/')).length);
        expect(pictures.filter(({ alt }) => !alt.el.trim() || !alt.en.trim())).toEqual([]);
        const drawn = JSON.stringify([pack!.sections, pack!.rules, pack!.opening]);
        const unused = Object.entries(pack!.pictures).filter(([id, { number }]) => !drawn.includes(id) && !drawn.includes(`var(--p${number})`));
        expect(unused).toEqual([]);
    });

    it('opens with its red curtain, the flags along the top and his line', async () => {
        const { pack, files } = await compileDesign(circusFiles(), { measure });
        const { id, pictures, text } = pack!.opening!;
        expect([id, files[pictures.curtain], files[pictures.trim!]]).toEqual(['curtain', 'img/curtain.webp', 'img/flags.webp']);
        expect(text).toEqual({ el: 'Κυρίες, κύριοι και παιδιά…', en: 'Ladies, gentlemen and children…' });
    });

    // A guest's screen reader says what the page is about once.
    it('has one first heading, the name on the cover', async () => {
        const { pack } = await compileDesign(circusFiles(), { measure });
        expect(JSON.stringify(pack!.sections).split('"tag":"h1"')).toHaveLength(2);
        expect(JSON.stringify(pack!.sections.cover)).toContain('"tag":"h1"');
    });

    it('gives the same pack every time', async () => {
        const [one, two] = await Promise.all([compileDesign(circusFiles(), { measure }), compileDesign(circusFiles(), { measure })]);
        expect(one).toEqual(two);
    });
});

// The example every designer starts from.
it('compiles the guide’s own small design', async () => {
    const { pack, problems } = await compileDesign(guideFiles(), { measure });
    expect(problems).toEqual([]);
    expect(Object.keys(pack!.sections)).toEqual(['cover', 'invitation', 'parents', 'rsvp']);
});

// An event's saved design must not change because the compiler learns something new.
it('reads the family’s sections as it did when they were the only two', async () => {
    const css =
        '.ring { background: url(img/a.webp) } .tiger[data-play="jump"] img { rotate: 1deg } [data-appear="pop"][data-seen], h2 { color: red }';
    const body =
        '<section data-section="parents" class="sheet"><h2 data-text="heading" data-appear="pop"></h2><p data-text="hint"></p>' +
        '<div class="cast" data-each="people"><div class="card" data-item><div class="ring" style="--ring: #ffd98a">' +
        '<button class="tiger" data-on-tap="jump" data-on-seen="jump" data-label="tiger" data-burst="stars"><img src="img/a.webp" data-decor></button></div>' +
        ' <b data-text="name"></b> <span data-text="label"></span></div></div></section>';
    const { pack, problems } = await compileSmall({ css, body });
    expect(problems).toEqual([]);
    const [picture] = Object.keys(pack!.pictures);
    expect(pack!.sections).toEqual({
        parents: {
            tag: 'section',
            classes: ['dz_section', 'dz_section-parents', 'dz-sheet'],
            marks: { section: 'parents' },
            children: [
                {
                    tag: 'h2',
                    classes: ['dz_text', 'dz_text-heading', 'dz_appear', 'dz_appear-pop'],
                    marks: { text: 'heading', appear: 'pop' },
                },
                { tag: 'p', classes: ['dz_text', 'dz_text-hint'], marks: { text: 'hint' } },
                {
                    tag: 'div',
                    classes: ['dz-cast', 'dz_each', 'dz_each-people'],
                    marks: { each: 'people' },
                    children: [
                        {
                            tag: 'div',
                            classes: ['dz-card', 'dz_item'],
                            marks: { item: '' },
                            children: [
                                {
                                    tag: 'div',
                                    classes: ['dz-ring'],
                                    style: [['--my-ring', '#ffd98a']],
                                    children: [
                                        {
                                            tag: 'button',
                                            classes: [
                                                'dz-tiger',
                                                ...['dz_on-tap', 'dz_on-tap-jump', 'dz_on-seen', 'dz_on-seen-jump'],
                                                ...['dz_label', 'dz_label-tiger', 'dz_burst', 'dz_burst-stars'],
                                            ],
                                            marks: { 'on-tap': 'jump', 'on-seen': 'jump', label: 'tiger', burst: 'stars' },
                                            children: [{ tag: 'img', picture, classes: ['dz_decor'], marks: { decor: '' } }],
                                        },
                                    ],
                                },
                                { tag: 'b', classes: ['dz_text', 'dz_text-name'], marks: { text: 'name' }, space: true },
                                { tag: 'span', classes: ['dz_text', 'dz_text-label'], marks: { text: 'label' }, space: true },
                            ],
                        },
                    ],
                },
            ],
        },
    });
    expect(pack!.rules).toEqual([
        { selector: '.dz-ring', style: [['background', 'var(--p1)']] },
        { selector: '.dz-tiger[data-play="jump"] img:where(.dz)', style: [['rotate', '1deg']] },
        { selector: '.dz_appear-pop[data-seen]:where(.dz), h2:where(.dz)', style: [['color', 'red']] },
    ]);
});

describe('the opening', () => {
    const word = { el: 'Λέξη', en: 'Word' };
    const opening = (pictures: object, more: object = {}) => ({ json: { opening: { id: 'curtain', pictures, ...more } } });

    it('names its pictures as the rest of the pack does', async () => {
        const { pack, problems } = await compileSmall(opening({ curtain: 'img/a.webp', trim: 'img/a.webp' }, { text: word }));
        expect(problems).toEqual([]);
        const [picture] = Object.keys(pack!.pictures);
        expect(pack!.opening).toEqual({ id: 'curtain', pictures: { curtain: picture, trim: picture }, text: word });
    });

    // An invitation keeps the id of the design it was made with.
    it('changes nothing of a design without one', async () => {
        const [without, withOne] = await Promise.all([compileSmall({}), compileSmall(opening({ curtain: 'img/a.webp' }))]);
        expect(without.pack!.id).toBe('5b9123c667');
        expect(without.pack).not.toHaveProperty('opening');
        expect(withOne.pack!.id).not.toBe(without.pack!.id);
    });

    it.each([
        [opening({ curtain: 'img/typo.webp' }), 'pictureMissing', 'img/typo.webp'],
        [opening({ curtain: 'img/a.webp', trim: 'img/typo.webp' }), 'pictureMissing', 'img/typo.webp'],
        [opening({ curtain: 'https://example.com/a.webp' }), 'address', 'https://example.com/a.webp'],
        [opening({ trim: 'img/a.webp' }), 'designFile', 'opening.pictures.curtain'],
        [opening({ curtain: 'img/a.webp' }, { id: 'doors' }), 'designFile', 'opening.id'],
    ])('refuses %j', async (design, code, detail) => {
        expect(await problemsOf(design)).toEqual([[code, detail]]);
    });
});

describe('elements', () => {
    it.each([
        [{ body: section('<script>alert(1)</script>') }, 'tag', 'script'],
        [{ head: '<script src="https://example.com/x.js"></script>' }, 'tag', 'script'],
        [{ body: section('<iframe src="https://example.com"></iframe>') }, 'tag', 'iframe'],
        [{ body: section('<a href="https://example.com"></a>') }, 'tag', 'a'],
        [{ body: section('<form></form>') }, 'tag', 'form'],
        [{ body: section('<img src="img/a.webp" onerror="alert(1)">') }, 'attribute', 'onerror (img)'],
        [{ body: section('<div onclick="alert(1)"></div>') }, 'attribute', 'onclick (div)'],
        [{ body: section('<img src="https://example.com/a.png">') }, 'address', 'https://example.com/a.png'],
        [{ body: section('<img src="data:image/png;base64,AA">') }, 'address', 'data:image/png;base64,AA'],
        [{ body: section('<img src="img/typo.webp">') }, 'pictureMissing', 'img/typo.webp'],
        [{ body: section('<img src="">') }, 'pictureMissing', undefined],
        [{ body: section('<img srcset="https://example.com/a.png 2x" src="img/a.webp">') }, 'attribute', 'srcset (img)'],
        [{ body: section('<div style="position: fixed"></div>') }, 'position', 'fixed'],
        [{ body: section('<p>Hello</p>') }, 'looseText', 'Hello'],
        [{ body: section('<p>♥</p>') }, 'looseText', '♥'],
        [{ body: `Hello${PLAIN_SECTION}` }, 'looseText', 'Hello'],
        [{ body: `&amp;${PLAIN_SECTION}` }, 'looseText', '&'],
        [{ body: section('<p data-text="nothing"></p>') }, 'placeUnknown', 'nothing'],
        [{ body: section('<h2 data-text="heading"><img src="img/a.webp"></h2>') }, 'placeNotEmpty', 'heading'],
        [{ body: section('<h2 data-text="heading"><iframe src="https://example.com"></iframe></h2>') }, 'placeNotEmpty', 'heading'],
        [{ body: section('<h2 data-text="heading">♥</h2>') }, 'placeNotEmpty', 'heading'],
        [{ body: section('<img src="img/a.webp" data-text="heading">') }, 'attribute', 'data-text (img)'],
        [{ body: section('<img src="img/a.webp" data-each="people">') }, 'attribute', 'data-each (img)'],
        [{ body: section('<br data-text="heading">') }, 'attribute', 'data-text (br)'],
        [{ body: section('<br data-each="people">') }, 'attribute', 'data-each (br)'],
        [{ body: section('<div data-on-tap="jump"></div>') }, 'tapButton', 'div'],
        [{ body: section('<h2 data-text="heading" data-on-tap="jump"></h2>') }, 'tapButton', 'h2'],
        [{ body: section('<h2 data-text="heading" data-each="friends"></h2>') }, 'list', 'friends'],
        [{ body: section('<button></button>') }, 'buttonName', 'button'],
        [{ body: section('<button data-label="horse"></button>') }, 'label', 'horse'],
        [{ body: section('<button data-text="heading" data-label="horse"></button>') }, 'label', 'horse'],
        // Every object has one of these, and no design a label called so.
        [{ body: section('<button data-label="constructor"></button>') }, 'label', 'constructor'],
        // Everybody would be drawn again for everybody, at every level.
        [{ body: people(`<div data-item><b data-text="name"></b><i>${LIST}</i></div>`) }, 'list', 'people'],
        [{ body: section('<div style="length: 40px"></div>') }, 'value', 'length: 40px'],
        [{ css: '.a { grid-column: 1 / 1000000 }' }, 'value', 'grid-column: 1/1000000'],
        [{ css: '> .a { color: red }' }, 'selector', '> .dz-a'],
        [{ body: section('<div data-fly></div>') }, 'mark', 'data-fly'],
        [{ body: section('<div id="a b"></div>') }, 'attribute', 'id="a b"'],
        [{ body: '<div></div>' }, 'outsideSection', 'div'],
        [{ body: `${PLAIN_SECTION}<script src="app.js"></script>` }, 'tag', 'script'],
        [{ body: `<form></form>${PLAIN_SECTION}` }, 'tag', 'form'],
        [{ body: '<section data-section="party"></section>' }, 'sectionUnknown', 'party'],
        [{ body: PLAIN_SECTION + PLAIN_SECTION }, 'sectionTwice', 'godparents'],
        [{ body: '<section data-section="godparents"></section>' }, 'placeMissing', 'name'],
        [{ body: people('<p data-item><b data-text="name"></b></p><p data-item></p>') }, 'placeMissing', 'name'],
        [{ body: people('') }, 'placeMissing', 'name'],
        [{ body: people('<p data-item></p>', '<p data-item><b data-text="name"></b></p>') }, 'placeMissing', 'name'],
        // The looks take turns, so somebody would get this one.
        [{ body: people('<p data-item><b data-text="name"></b></p><i></i>') }, 'itemOnly', 'people'],
        [{ head: '<link rel="stylesheet" href="https://example.com/a.css">' }, 'address', 'https://example.com/a.css'],
        [{ head: '<link rel="preconnect" href="//example.com">' }, 'address', '//example.com'],
        [{ head: '<link rel="stylesheet" href="style.css">' }, 'fileMissing', 'style.css'],
        [{ head: '<link rel="icon" href="img/a.webp">' }, 'tag', 'link'],
        [{ head: '<style media="print">.a { color: red }</style>' }, 'attribute', 'media (style)'],
        [{ json: { texts: {} } }, 'headingWords', 'heading'],
        [{ json: { pictures: {} } }, 'pictureWords', 'img/a.webp'],
        [{ json: { colors: {} } }, 'designFile', 'colors.text'],
    ])('refuses %j', async (design, code, detail) => {
        expect(await problemsOf(design)).toContainEqual([code, detail]);
    });

    it('leaves out the designer’s own checker', async () => {
        expect((await compileSmall({ body: `${PLAIN_SECTION}<script src="design-kit.js"></script>` })).problems).toEqual([]);
    });

    it('takes a list whose every look has the name, also on the look itself', async () => {
        expect(await problemsOf({ body: people('<b data-item data-text="name"></b><p data-item><b data-text="name"></b></p>') })).toEqual([]);
    });

    it('keeps the space between two elements', async () => {
        const look = '<p data-item>\n<b data-text="name"></b> <!-- and --><i></i><span></span>\n</p>';
        const { pack } = await compileSmall({ body: people(look) });
        const list = pack?.sections.godparents?.children?.[1];
        expect(list?.children?.[0].children?.map(({ tag, space }) => [tag, space])).toEqual([
            ['b', undefined],
            ['i', true],
            ['span', undefined],
        ]);
    });

    it('names the section of what is wrong in an element’s own style', async () => {
        const style = 'color: red !important; background: url(https://example.com/a.png)';
        expect((await compileSmall({ body: section(`<div style="${style}"></div>`) })).problems).toEqual([
            { code: 'important', section: 'godparents', detail: 'color' },
            { code: 'address', section: 'godparents', detail: 'https://example.com/a.png' },
        ]);
    });

    // The browser reads the styles of a page it only parses, and a few thousand open brackets take its tab with them.
    const deep = (open: string) => `${open.repeat(3000)}.a${')'.repeat(3000)} { color: red }`;
    const DEEP = deep(':is(');
    it.each([
        ['rules in rules', smallDesign({ css: '.a{'.repeat(3000) }), '.a{'],
        ['selectors in selectors', smallDesign({ css: DEEP }), ':is('],
        // A bracket in a comment or between quotes closes nothing.
        ['selectors with comments', smallDesign({ css: deep(':is(/*)*/') }), ':is('],
        ['selectors with quotes', smallDesign({ css: deep(':is(")"') }), ':is('],
        ['selectors with an odd quote in a comment', smallDesign({ css: deep(':is(/*")*/') }), ':is('],
        ['selectors with a quote that is only a sign', smallDesign({ css: `.a\\"b, ${deep(':is(/*)*/')} .c\\"d {}` }), ':is('],
        ['selectors in a file', withFile('style.css', DEEP, { head: '<link rel="stylesheet" href="style.css">' }), ':is('],
        [
            'sums in an element’s own style',
            smallDesign({ body: section(`<i style="width: ${'calc('.repeat(3000)}1px${')'.repeat(3000)}"></i>`) }),
            'calc(',
        ],
    ])('reports %s that go too deep', async (_, files, part) => {
        const { problems } = await compileDesign(files, { measure });
        expect(problems).toEqual([{ code: 'cssSyntax', detail: expect.stringContaining(part.repeat(10)) }]);
    });

    it('names the variable that comes to too much text', async () => {
        const ten = (name: string) => Array(10).fill(`var(${name})`).join();
        const field = `--dot: 1px 1px red; --row: ${ten('--dot')}; --field: ${ten('--row')}`;
        // Too long for one style, and short enough for one but used too often.
        expect(await problemsOf({ css: `:root { ${field}; --sky: ${ten('--field')} }` })).toEqual([['tooBig', 'rules.--sky']]);
        const often = `:root { ${field} } ${'.a { box-shadow: var(--field) }'.repeat(200)} .b { box-shadow: var(--dot) }`;
        expect(await problemsOf({ css: often })).toEqual([['tooBig', 'rules.--field']]);
        expect(await problemsOf({ css: `:root { ${field} } .a { box-shadow: ${Array(5).fill('var(--field)').join()}, var(--dot) }` })).toEqual([
            ['tooBig', 'rules.--field'],
        ]);
    });

    it('names the grid that has too many lines', async () => {
        const css = (lines: number) => `.g { --rows: ${lines} } .a { --end: calc(var(--rows) + 1); grid-row: 1 / var(--end) }`;
        expect(await problemsOf({ css: css(12) })).toEqual([]);
        expect(await problemsOf({ css: css(5000) })).toEqual([['tooBig', 'rules.grid-row: 1/var(--end)']]);
    });

    it('takes nothing on html and body but their language', async () => {
        const page = (html: string, body: string) => `<!doctype html><html ${html}><body ${body}>${PLAIN_SECTION}</body></html>`;
        const compile = (text: string) => compileDesign(withFile('index.html', text), { measure });
        expect((await compile(page('lang="el"', ''))).problems).toEqual([]);
        expect((await compile(page('lang="el" id="top"', 'class="night" style="color: red" onload="alert(1)"'))).problems).toEqual(
            ['id (html)', 'class (body)', 'style (body)', 'onload (body)'].map((detail) => ({ code: 'attribute', detail })),
        );
    });

    it('reads the .css files the page links to, in the page’s order', async () => {
        const head = '<style>.a { color: red }</style><link rel="stylesheet" href="style.css">';
        const files = withFile('style.css', '.b { background: url(img/a.webp) }', { head, css: '.c { color: red }' });
        const { pack, problems } = await compileDesign(files, { measure });
        expect(problems).toEqual([]);
        expect(pack?.rules.map(({ selector }) => selector)).toEqual(['.dz-a', '.dz-b', '.dz-c']);
    });

    it('reports what is wrong in a .css file, and a link that says more than where it is', async () => {
        const head = '<link rel="stylesheet" href="style.css" media="print">';
        const { problems } = await compileDesign(withFile('style.css', 'h2 { position: fixed }', { head }), { measure });
        expect(problems).toEqual([
            { code: 'attribute', detail: 'media (link)' },
            { code: 'position', detail: 'fixed' },
        ]);
    });

    it('says once what is wrong with a picture, however often it is used', async () => {
        const used = { css: '.a { background: url(img/a.webp) }', body: section('<img src="img/a.webp">') };
        expect(await problemsOf({ ...used, json: { pictures: {} } })).toEqual([['pictureWords', 'img/a.webp']]);
        const broken = await compileDesign(smallDesign(used), { measure: () => Promise.reject(new Error('Not a picture')) });
        expect(broken.problems).toEqual([{ code: 'pictureMissing', detail: 'img/a.webp' }]);
        const large = await compileDesign(smallDesign(used), { measure: async () => ({ width: 5000, height: 10 }) });
        expect(large.problems).toEqual([{ code: 'pictureSize', detail: 'img/a.webp' }]);
    });

    it('gives two copies of one picture the same number', async () => {
        const word = { el: 'Λέξη', en: 'Word' };
        const design = { css: '.a { background: url(img/b.webp) }', json: { pictures: { 'img/a.webp': word, 'img/b.webp': word } } };
        const { pack } = await compileDesign(withFile('img/b.webp', 'a picture', design), { measure });
        expect(Object.values(pack!.pictures).map(({ number }) => number)).toEqual([1]);
        expect(pack!.rules).toEqual([{ selector: '.dz-a', style: [['background', 'var(--p1)']] }]);
    });

    it('says which file is missing', async () => {
        const { problems } = await compileDesign(new Map(), { measure });
        expect(problems).toEqual([
            { code: 'fileMissing', detail: 'index.html' },
            { code: 'fileMissing', detail: 'design.json' },
        ]);
    });
});
