import { describe, expect, it } from 'vitest';

import { compileSmall } from '@/lib/designs/compile/testDesign';
import { DESIGN_SECTIONS, type DesignSectionName } from '@/lib/designs/contract';

const words = { el: 'Λέξη', en: 'Word' };
const numbered = { el: 'Σκάσατε {n}!', en: 'You popped {n}!' };
const GAME_WORDS = { start: words, again: words, result: numbered, resultOne: words, record: numbered };
const texts = {
    ...Object.fromEntries(DESIGN_SECTIONS.map((name) => [name, { heading: words, hint: words }])),
    game: { heading: words, hint: words, ...GAME_WORDS },
};

const text = (name: string) => `<p data-text="${name}"></p>`;
const app = (name: string) => `<div data-app="${name}"></div>`;
const PHOTO = '<div data-photo="photo"></div>';
const look = (inside: string, kind = '') => `<div data-item="${kind}">${inside}</div>`;
const list = (name: string, ...looks: string[]) => `<div data-each="${name}">${looks.join('')}</div>`;

const BALLOON = '<button data-item data-label="tiger"></button>';
const play = (inside = BALLOON, marks = '') => `<div data-game="tap"${marks}>${inside}</div>`;

const VISIT = text('name') + text('sessions') + app('map');
const PERSON = text('name');

// Every section with everything it may hold (docs/designs/guide.md, Sections).
const SECTIONS: Record<DesignSectionName, string> = {
    cover: text('title') + text('date') + text('time') + text('place') + PHOTO + app('rsvp-link'),
    invitation: text('text'),
    countdown: ['days', 'hours', 'minutes', 'seconds', 'daysLabel', 'hoursLabel', 'minutesLabel', 'secondsLabel'].map(text).join(''),
    date: app('calendar') + ['date', 'weekday', 'day', 'month', 'year', 'time'].map(text).join(''),
    baby: text('name') + text('message') + PHOTO,
    parents: list('people', look(PERSON + text('label') + PHOTO)),
    godparents: list('people', look(PERSON + PHOTO)),
    names: text('first') + text('second'),
    couple: list('people', look(PERSON + text('role') + text('familyLabel') + text('family') + PHOTO)),
    sponsors: list('people', look(PERSON + PHOTO)),
    story: list('items', look(text('title') + text('text') + text('subtitle'))),
    schedule: app('calendar') + list('items', look(text('title') + app('session-reply') + text('time') + text('place') + text('day'))),
    places: list('items', look(VISIT, 'ceremony'), look(VISIT, 'welcome'), look(VISIT, 'reception'), look(VISIT + text('address'))),
    game: play() + app('game-start') + text('result') + text('score') + text('seconds'),
    photos: list('items', look(PHOTO)),
    photo: PHOTO,
    'dress-code': text('note') + list('colors', look('')),
    wishes: app('wish-form') + app('wish-links') + list('items', look(text('text') + text('author'))),
    gift: app('gift-details'),
    stay: text('subtitle') + list('items', look(text('name') + app('links') + text('address'))),
    faq: list('items', look(text('question') + text('answer'))),
    contact: list('people', look(app('links') + text('name'))),
    rsvp: app('rsvp'),
    plain: app('content'),
};
// All but the one whose inside is the app's.
const OWN_SECTIONS = DESIGN_SECTIONS.filter((name) => name !== 'plain');

const inSection = (name: DesignSectionName, inside: string) => `<section data-section="${name}">${inside}</section>`;
const problemsOf = async (name: DesignSectionName, inside: string) =>
    (await compileSmall({ body: inSection(name, inside), json: { texts } })).problems.map(({ code, detail }) => [code, detail]);
// A section with nothing wrong in it, and this in it too.
const problemsWith = (name: DesignSectionName, more: string) => problemsOf(name, SECTIONS[name] + more);

describe('the places of a section', () => {
    it.each(OWN_SECTIONS)('takes everything "%s" may have', async (name) => {
        expect(await problemsWith(name, text('heading') + text('hint') + app('extras'))).toEqual([]);
        expect(await problemsWith(name, `<div data-scroll></div>${app('scroll-buttons')}`)).toEqual([]);
    });

    // What the host wrote and added is all in the app's part, whatever their section is.
    it('takes in "plain" only the app’s part, and pictures around it', async () => {
        expect(await problemsWith('plain', '<img src="img/a.webp"><button data-label="tiger" data-on-tap="shake"></button>')).toEqual([]);
        for (const [more, detail] of [
            [text('heading'), 'heading'],
            [text('hint'), 'hint'],
            [app('extras'), 'extras'],
            [`<div data-scroll></div>${app('scroll-buttons')}`, 'scroll-buttons'],
            ['<i data-if="hint"></i>', 'hint'],
        ])
            expect(await problemsWith('plain', more)).toEqual([['placeUnknown', detail]]);
    });

    it.each<[DesignSectionName, string, string]>([
        ['cover', text('title'), 'title'],
        ['cover', text('date'), 'date'],
        ['invitation', text('text'), 'text'],
        ['date', text('date'), 'date'],
        ['date', app('calendar'), 'calendar'],
        ['countdown', text('days'), 'days'],
        ['baby', text('name'), 'name'],
        ['parents', PERSON, 'name'],
        ['godparents', PERSON, 'name'],
        ['names', text('first'), 'first'],
        ['names', text('second'), 'second'],
        ['couple', PERSON, 'name'],
        ['sponsors', PERSON, 'name'],
        ['story', text('title'), 'title'],
        ['story', text('text'), 'text'],
        ['dress-code', text('note'), 'note'],
        ['schedule', app('calendar'), 'calendar'],
        ['schedule', text('title'), 'title'],
        ['schedule', app('session-reply'), 'session-reply'],
        ['places', app('map'), 'map'],
        ['places', text('sessions'), 'sessions'],
        ['game', app('game-start'), 'game-start'],
        ['game', text('result'), 'result'],
        ['photos', PHOTO, 'photo'],
        ['photo', PHOTO, 'photo'],
        ['wishes', app('wish-form'), 'wish-form'],
        ['wishes', app('wish-links'), 'wish-links'],
        ['wishes', text('text'), 'text'],
        ['gift', app('gift-details'), 'gift-details'],
        ['stay', text('name'), 'name'],
        ['stay', app('links'), 'links'],
        ['faq', text('question'), 'question'],
        ['faq', text('answer'), 'answer'],
        ['contact', app('links'), 'links'],
        ['rsvp', app('rsvp'), 'rsvp'],
        ['plain', app('content'), 'content'],
    ])('misses in "%s" the place %s', async (name, place, detail) => {
        // Left out once: with several looks, the others still have it.
        expect(await problemsOf(name, SECTIONS[name].replace(place, ''))).toEqual([['placeMissing', detail]]);
    });

    it.each<[DesignSectionName, string]>([
        ['parents', 'people'],
        ['godparents', 'people'],
        ['couple', 'people'],
        ['sponsors', 'people'],
        ['story', 'items'],
        ['dress-code', 'colors'],
        ['schedule', 'items'],
        ['places', 'items'],
        ['photos', 'items'],
        ['wishes', 'items'],
        ['stay', 'items'],
        ['faq', 'items'],
        ['contact', 'people'],
    ])('misses the list of "%s"', async (name, items) => {
        const withoutList = SECTIONS[name].replace(/<div data-each[\s\S]*$/, '');
        expect((await problemsOf(name, withoutList))[0]).toEqual(['list', items]);
    });

    it.each<[DesignSectionName, string, string]>([
        // Of another section
        ['invitation', app('calendar'), 'calendar'],
        ['gift', text('title'), 'title'],
        ['gift', PHOTO, 'photo'],
        ['cover', app('content'), 'content'],
        // A photo has one name
        ['cover', '<div data-photo="picture"></div>', 'picture'],
        // A list's own, outside it
        ['schedule', app('session-reply'), 'session-reply'],
        ['parents', PHOTO, 'photo'],
        ['wishes', text('author'), 'author'],
        ['contact', app('links'), 'links'],
        ['couple', text('family'), 'family'],
        ['story', text('subtitle'), 'subtitle'],
        // Nothing here scrolls
        ['photos', app('scroll-buttons'), 'scroll-buttons'],
    ])('doesn’t know in "%s" the place %s', async (name, more, detail) => {
        expect(await problemsWith(name, more)).toEqual([['placeUnknown', detail]]);
    });

    it.each<[DesignSectionName, string, string, string]>([
        ['schedule', 'items', text('title') + app('session-reply') + app('calendar'), 'calendar'],
        ['godparents', 'people', PERSON + text('hint'), 'hint'],
        ['godparents', 'people', PERSON + text('heading'), 'heading'],
        ['godparents', 'people', PERSON + text('label'), 'label'],
        ['godparents', 'people', PERSON + app('extras'), 'extras'],
        ['godparents', 'people', `${PERSON}<div data-scroll></div>${app('scroll-buttons')}`, 'scroll-buttons'],
    ])('doesn’t know in an item of "%s" (%s) what stands outside it: %s', async (name, items, inside, detail) => {
        const outside = name === 'schedule' ? app('calendar') : '';
        expect(await problemsOf(name, outside + list(items, look(inside)))).toEqual([['placeUnknown', detail]]);
    });

    it.each<[DesignSectionName, string, string]>([
        ['cover', '<div data-photo="photo"><img src="img/a.webp"></div>', 'photo'],
        ['invitation', '<div data-app="extras">♥</div>', 'extras'],
        ['invitation', '<div data-app="extras"><p data-text="hint"></p></div>', 'extras'],
    ])('refuses in "%s" the filled place %s', async (name, more, detail) => {
        expect(await problemsWith(name, more)).toEqual([['placeNotEmpty', detail]]);
    });

    // Only one of them could be drawn, and a Must place could be the other.
    it('refuses two places in one element', async () => {
        expect(await problemsWith('invitation', '<div data-text="hint" data-app="extras"></div>')).toEqual([['mark', 'data-app']]);
    });

    it.each(['img', 'br'])('refuses a place in <%s>, which holds nothing', async (tag) => {
        const source = tag === 'img' ? ' src="img/a.webp"' : '';
        expect(await problemsWith('cover', `<${tag}${source} data-photo="photo">`)).toEqual([['attribute', `data-photo (${tag})`]]);
        expect(await problemsWith('cover', `<${tag}${source} data-app="extras">`)).toEqual([['attribute', `data-app (${tag})`]]);
    });

    // The photo may be missing, and then nothing says what the button is.
    it('wants a name for a button with a photo in it', async () => {
        expect(await problemsWith('cover', '<button data-photo="photo"></button>')).toEqual([['buttonName', 'button']]);
        expect(await problemsWith('cover', '<button data-photo="photo" data-label="tiger"></button>')).toEqual([]);
        expect(await problemsWith('cover', '<button data-text="hint"></button>')).toEqual([]);
    });

    // It is a link, a button or a form: a tap would count for both, and a browser takes a button out of a button.
    it.each<[DesignSectionName, string, string]>([
        ['gift', '<button data-label="tiger"><i><b data-app="gift-details"></b></i></button>', 'data-app="gift-details" (button)'],
        ['gift', '<button data-label="tiger" data-app="gift-details"></button>', 'data-app="gift-details" (button)'],
        [
            'schedule',
            app('calendar') + list('items', `<button data-item>${text('title')}<i data-app="session-reply"></i></button>`),
            'data-app="session-reply" (button)',
        ],
    ])('refuses in "%s" a part of the app in a button', async (name, body, detail) => {
        expect(await problemsOf(name, body)).toEqual([['mark', detail]]);
    });

    it.each(['p', 'h1', 'h2', 'h3', 'h4'])('refuses a part of the app in a <%s>', async (tag) => {
        const refused = [['mark', `data-app="gift-details" (${tag})`]];
        expect(await problemsOf('gift', `<${tag} data-app="gift-details"></${tag}>`)).toEqual(refused);
        expect(await problemsOf('gift', `<${tag}><i><b data-app="gift-details"></b></i></${tag}>`)).toEqual(refused);
        expect(await problemsOf('gift', `<div data-app="gift-details"></div><${tag} data-text="hint"></${tag}>`)).toEqual([]);
    });

    it.each([
        ['<div data-photo></div>', 'data-photo'],
        ['<p data-text></p>', 'data-text'],
        ['<div data-app></div>', 'data-app'],
        ['<i data-if></i>', 'data-if'],
        ['<i data-unless=""></i>', 'data-unless'],
    ])('names the mark that says nothing: %s', async (more, detail) => {
        expect(await problemsWith('cover', more)).toEqual([['placeUnknown', detail]]);
    });

    it('names a filled place and a list that say nothing', async () => {
        expect(await problemsWith('cover', '<div data-app>♥</div>')).toEqual([
            ['placeUnknown', 'data-app'],
            ['placeNotEmpty', 'data-app'],
        ]);
        expect(await problemsWith('gift', '<div data-each></div>')).toEqual([['list', 'data-each']]);
    });

    // A colour is all there is to it, so its look needs no place. Without a look none would be drawn.
    it('takes an empty look for a colour, and wants one', async () => {
        const colours = (...looks: string[]) => problemsOf('dress-code', text('note') + list('colors', ...looks));
        expect(await colours('<i data-item style="background: var(--item-color)"></i>', look(''))).toEqual([]);
        expect(await colours()).toEqual([['list', 'colors']]);
        expect(await colours(look(text('note')))).toEqual([['placeUnknown', 'note']]);
    });

    // What the host adds goes into the section, and a place holds nothing else. It is there, so it isn't missing.
    it.each<[DesignSectionName, string, string]>([
        ['rsvp', 'data-app="rsvp"', ''],
        ['invitation', 'data-text="text"', ''],
        ['photos', 'data-each="items"', '<div data-item data-photo="photo"></div>'],
    ])('refuses "%s" as a place itself: %s', async (name, mark, inside) => {
        const body = `<section data-section="${name}" ${mark}>${inside}</section>`;
        const { problems } = await compileSmall({ body, json: { texts } });
        expect(problems).toEqual([{ code: 'attribute', section: name, detail: `${mark.split('=')[0]} (section)` }]);
    });

    it('refuses a list in a section that has none', async () => {
        expect(await problemsWith('gift', list('items', look('')))).toEqual([['list', 'items']]);
    });
});

describe('data-if and data-unless', () => {
    it.each<[DesignSectionName, string]>([
        ['cover', 'place'],
        ['cover', 'photo'],
        ['cover', 'hint'],
        ['wishes', 'items'],
        ['names', 'second'],
        ['dress-code', 'colors'],
        ['game', 'playing'],
        ['game', 'result'],
    ])('ask in "%s" about %s', async (name, asked) => {
        expect(await problemsWith(name, `<i data-if="${asked}"></i><i data-unless="${asked}"></i>`)).toEqual([]);
    });

    it('ask in an item about its own places, and about the design’s own texts', async () => {
        const asks = '<i data-if="photo"></i><i data-unless="label"></i><i data-if="hint"></i>';
        expect(await problemsOf('parents', list('people', look(PERSON + asks)))).toEqual([]);
        expect(await problemsOf('couple', list('people', look(PERSON + asks.replace('label', 'family'))))).toEqual([]);
    });

    it.each<[DesignSectionName, string]>([
        ['gift', 'photo'],
        ['invitation', 'title'],
        ['invitation', 'playing'],
        ['wishes', 'people'],
        // A list's own, outside it
        ['parents', 'name'],
        ['parents', 'photo'],
        // The app's parts say nothing about themselves
        ['rsvp', 'rsvp'],
    ])('can’t ask in "%s" about %s', async (name, asked) => {
        expect(await problemsWith(name, `<i data-if="${asked}"></i>`)).toEqual([['placeUnknown', asked]]);
        expect(await problemsWith(name, `<i data-unless="${asked}"></i>`)).toEqual([['placeUnknown', asked]]);
    });

    it('can’t ask in an item about its list', async () => {
        expect(await problemsOf('parents', list('people', look(`${PERSON}<i data-if="people"></i>`)))).toEqual([['placeUnknown', 'people']]);
    });
});

describe('looks by kind', () => {
    const plain = look(VISIT);
    it('takes one of each kind beside plain ones', async () => {
        expect(await problemsOf('places', list('items', look(VISIT, 'reception'), plain, plain))).toEqual([]);
    });

    it.each([
        ['a kind it doesn’t know', list('items', look(VISIT, 'party'), plain), [['mark', 'data-item="party"']]],
        ['a kind twice', list('items', look(VISIT, 'welcome'), look(VISIT, 'welcome'), plain), [['mark', 'data-item="welcome"']]],
        ['no plain look', list('items', look(VISIT, 'ceremony')), [['list', 'items']]],
    ])('refuses %s', async (_, inside, problems) => {
        expect(await problemsOf('places', inside)).toEqual(problems);
    });

    it('refuses a kind in a list that has none', async () => {
        expect(await problemsOf('parents', list('people', look(PERSON, 'ceremony'), look(PERSON)))).toEqual([['mark', 'data-item="ceremony"']]);
    });

    it('needs every Must place in the look of a kind too', async () => {
        expect(await problemsOf('places', list('items', look(text('name'), 'ceremony'), plain))).toEqual([
            ['placeMissing', 'sessions'],
            ['placeMissing', 'map'],
        ]);
    });

    // It would be drawn once and for nobody.
    it('refuses an item outside a list', async () => {
        expect(await problemsWith('invitation', look(''))).toEqual([['mark', 'data-item']]);
        expect(await problemsOf('parents', list('people', look(`${PERSON}<i data-item></i>`)))).toEqual([['mark', 'data-item']]);
    });
});

describe('letters, sizes and boxes', () => {
    it('takes letters and a size that fits on a text, and on nothing else', async () => {
        expect(await problemsWith('invitation', '<h2 data-text="heading" data-letters data-fit></h2>')).toEqual([]);
        expect(await problemsWith('invitation', '<div data-letters data-fit></div>')).toEqual([
            ['mark', 'data-letters'],
            ['mark', 'data-fit'],
        ]);
        expect(await problemsWith('invitation', '<div data-app="extras" data-fit></div>')).toEqual([['mark', 'data-fit']]);
        // It would have the class of what a box holds, and nobody could tap it.
        const box = '<button data-box="inside" data-label="tiger"></button>';
        expect(await problemsWith('invitation', box)).toContainEqual(['mark', 'data-box="inside"']);
    });

    const box = '<button data-box data-label="tiger"></button>';
    const inside = '<div data-box-inside></div>';
    const people = (...looks: string[]) => list('people', ...looks.map((one) => look(PERSON + one)));

    it.each<[string, DesignSectionName, string]>([
        ['in the section', 'gift', app('gift-details') + box + inside],
        ['two for one', 'gift', app('gift-details') + box + box + inside],
        ['in the same item', 'parents', people(box + inside, box + inside)],
        ['one for every item', 'parents', people(box) + inside],
        ['in its item, and another in the section', 'parents', people(box + inside) + box + inside],
        ['one that opens it, and one in it that closes it', 'gift', `${box}<div data-box-inside>${box}${app('gift-details')}</div>`],
        ['in an item that another one opens', 'parents', `${box}<div data-box-inside>${people(box + inside)}</div>`],
    ])('takes a box with what it opens: %s', async (_, name, body) => {
        expect(await problemsOf(name, body)).toEqual([]);
    });

    it.each<[string, DesignSectionName, string, string[]]>([
        ['a box that opens nothing', 'gift', app('gift-details') + box, ['data-box']],
        ['something no box opens', 'gift', app('gift-details') + inside, ['data-box-inside']],
        // Which of the items would it open?
        ['a box outside the list and its inside in an item', 'parents', people(inside) + box, ['data-box', 'data-box-inside']],
        ['a box in one look and its inside in another', 'parents', people(box, inside), ['data-box', 'data-box-inside']],
        ['the section’s inside when every item has its own', 'parents', people(box + inside) + inside, ['data-box-inside']],
        // Closed, it takes no space, and the button is gone with it.
        ['a box in what it opens', 'gift', `<div data-box-inside>${box}${app('gift-details')}</div>`, ['data-box (data-box-inside)']],
        ['a box in what it opens, in an item', 'parents', people(`<div data-box-inside>${box}</div>`), ['data-box (data-box-inside)']],
        [
            'a box that is what it opens',
            'gift',
            `${app('gift-details')}<button data-box data-box-inside data-label="tiger"></button>`,
            ['data-box (data-box-inside)'],
        ],
    ])('refuses %s', async (_, name, body, details) => {
        expect(await problemsOf(name, body)).toEqual(details.map((detail) => ['mark', detail]));
    });

    it('takes a box only on a button', async () => {
        expect(await problemsWith('gift', `<div data-box></div>${inside}`)).toEqual([['tapButton', 'div']]);
    });
});

describe('stars and dust', () => {
    it('takes stars on anything, and dust on a section', async () => {
        const body = `<section data-section="godparents" data-burst="dust"><i data-burst="stars"></i>${SECTIONS.godparents}</section>`;
        expect((await compileSmall({ body })).problems).toEqual([]);
    });

    it.each(['dust', 'snow', ''])('refuses data-burst="%s" on an element', async (value) => {
        expect(await problemsWith('godparents', `<i data-burst="${value}"></i>`)).toEqual([['mark', `data-burst="${value}"`]]);
    });
});

describe('the game', () => {
    const REST = app('game-start') + text('result');
    const withWords = async (own: object) => {
        const all = { ...texts, game: { heading: words, ...own } };
        const { problems } = await compileSmall({ body: inSection('game', play() + REST), json: { texts: all } });
        return problems.map(({ code, detail }) => [code, detail]);
    };

    it.each(['', ' data-seconds="5"', ' data-seconds="20"', ' data-seconds="60"', ' data-burst="stars"'])(
        'takes a play area with%s',
        async (marks) => {
            expect(await problemsOf('game', play(BALLOON + BALLOON, marks) + REST)).toEqual([]);
        },
    );

    it.each(['4', '61', '020', '7.5', 'twenty', ''])('refuses a game of "%s" seconds', async (seconds) => {
        expect(await problemsOf('game', play(BALLOON, ` data-seconds="${seconds}"`) + REST)).toEqual([['mark', `data-seconds="${seconds}"`]]);
    });

    it.each<[string, string, [string, string][]]>([
        ['without a play area', '', [['placeMissing', 'data-game']]],
        ['with two', play() + play(), [['mark', 'data-game']]],
        ['with nothing to tap', play(''), [['placeMissing', 'data-item']]],
        ['of another kind', play().replace('tap', 'catch'), [['mark', 'data-game="catch"']]],
        ['with seconds that belong to nothing', `${play()}<i data-seconds="20"></i>`, [['mark', 'data-seconds']]],
        ['with something else in it', play(`${BALLOON}<i></i>`), [['itemOnly', 'data-game']]],
        ['with a look that is no button', play('<div data-item data-label="tiger"></div>'), [['tapButton', 'div']]],
        ['with a look without a name', play('<button class="red" data-item></button>'), [['buttonName', 'red']]],
        ['with a look of a kind', play(BALLOON.replace('data-item', 'data-item="gold"')), [['mark', 'data-item="gold"']]],
        ['with a text in a look', play('<button data-item data-label="tiger"><b data-text="score"></b></button>'), [['placeUnknown', 'score']]],
        // Gone at the end, it could neither say the result nor hand the keyboard's focus back to the button.
        ['that comes and goes', play(BALLOON, ' data-if="playing"'), [['mark', 'data-if (data-game)']]],
        ['in something that does', `<div data-unless="result"><i>${play()}</i></div>`, [['mark', 'data-unless (data-game)']]],
        // It would stand still for the whole game, and count for nothing.
        ['with a look outside it', play() + BALLOON, [['mark', 'data-item']]],
        [
            'with a look deeper in it',
            play(`${BALLOON}<div>${BALLOON}</div>`),
            [
                ['itemOnly', 'data-game'],
                ['mark', 'data-item'],
            ],
        ],
    ])('refuses one %s', async (_, area, problems) => {
        expect(await problemsOf('game', area + REST)).toEqual(problems);
    });

    it('refuses a play area in any other section, and on the section itself', async () => {
        expect((await problemsWith('invitation', play()))[0]).toEqual(['mark', 'data-game']);
        const body = `<section data-section="game" data-game="tap">${BALLOON}</section>`;
        const { problems } = await compileSmall({ body, json: { texts } });
        expect(problems).toContainEqual({ code: 'attribute', section: 'game', detail: 'data-game (section)' });
    });

    it.each(Object.keys(GAME_WORDS))('needs the design’s own text for "%s"', async (name) => {
        expect(await withWords(Object.fromEntries(Object.entries(GAME_WORDS).filter(([key]) => key !== name)))).toEqual([['gameWords', name]]);
    });

    // Without it the guest would read how many there were, and not the number.
    it.each(['result', 'record'])('needs the number in "%s", in both languages', async (name) => {
        expect(await withWords({ ...GAME_WORDS, [name]: { ...numbered, en: 'You popped some!' } })).toEqual([['gameWords', `${name} {n}`]]);
    });

    it('goes into the pack as it is written, and a style can ask for its marks', async () => {
        const css = '[data-game="tap"][data-seconds="20"] > [data-item] { color: red }';
        const { pack, problems } = await compileSmall({ body: inSection('game', play(BALLOON, ' data-seconds="20"') + REST), css, json: { texts } });
        expect(problems).toEqual([]);
        expect(pack?.sections.game?.children?.[0]).toMatchObject({
            marks: { game: 'tap', seconds: '20' },
            classes: ['dz_game', 'dz_game-tap', 'dz_seconds', 'dz_seconds-20'],
        });
        expect(pack?.rules[0].selector).toBe('.dz_game-tap.dz_seconds-20:where(.dz) > .dz_item:where(.dz)');
    });
});

it('writes the new marks into the pack, with a class for each', async () => {
    const body = inSection('gift', `<button data-box data-label="tiger"></button><div data-box-inside><div data-app="gift-details"></div></div>`);
    const { pack } = await compileSmall({ body, css: '[data-box-inside][data-open] [data-app="gift-details"] { color: red }' });
    expect(pack?.sections.gift?.children).toEqual([
        { tag: 'button', marks: { box: '', label: 'tiger' }, classes: ['dz_box', 'dz_label', 'dz_label-tiger'] },
        {
            tag: 'div',
            marks: { 'box-inside': '' },
            classes: ['dz_box-inside'],
            children: [{ tag: 'div', marks: { app: 'gift-details' }, classes: ['dz_app', 'dz_app-gift-details'] }],
        },
    ]);
    expect(pack?.rules[0].selector).toBe('.dz_box-inside[data-open]:where(.dz) .dz_app-gift-details:where(.dz)');
});
