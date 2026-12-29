import { saved } from '@/components/designs/feed/designedFeedData';
import { compileSmall } from '@/lib/designs/compile/testDesign';
import type { InvitationSection } from '@/lib/invitation/sections';

// For tests: a small design with the sections the circus has none of, and the same sections as an event saves them.

const heading = { el: 'Τίτλος', en: 'Title' };
const PAGES = {
    date: '<div class="leaf" data-if="day"><i data-text="month"></i><b data-text="day"></b><i data-text="weekday"></i></div><p class="full" data-text="date"></p><p class="hour" data-text="time"></p><div data-app="calendar"></div>',
    baby: '<h3 data-text="name"></h3><p class="says" data-if="message"><span data-text="message"></span></p><div class="face" data-photo="photo"></div>',
    photo: '<div class="frame" data-if="photo"><div class="print" data-photo="photo"></div></div><div class="instead" data-unless="photo"><i></i></div>',
    stay: '<p class="over" data-text="subtitle"></p><div data-each="items"><div data-item><b data-text="name"></b><i data-text="address"></i><div class="ways" data-app="links"></div></div></div>',
    faq: '<div data-each="items"><div data-item><b data-text="question"></b><p data-text="answer"></p></div></div>',
    contact: '<div data-each="people"><div data-item><b data-text="name"></b><div class="ways" data-app="links"></div></div></div>',
    parents:
        '<div data-each="people"><div data-item><b data-text="name"></b><i data-text="label"></i><div class="face" data-if="photo"><i data-photo="photo"></i></div><div class="instead" data-unless="photo"></div></div></div>',
    names: '<b class="one" data-text="first"></b><i data-if="second"></i><b class="two" data-text="second"></b>',
    couple: ['first', 'second']
        .map(
            (look) =>
                `<div class="${look}" data-item><i data-text="role"></i><b data-text="name"></b><i data-text="familyLabel"></i><i data-text="family"></i><div class="face" data-photo="photo"></div><div class="instead" data-unless="photo"></div></div>`,
        )
        .join('')
        .replace(/^.*$/, '<div data-each="people">$&</div>'),
    sponsors: '<div data-each="people"><div data-item><b data-text="name"></b><div class="face" data-photo="photo"></div></div></div>',
    story: '<div data-each="items"><div data-item><h3 data-text="title"></h3><i data-text="subtitle"></i><p data-text="text"></p></div></div>',
    'dress-code':
        '<p data-text="note"></p><ul class="pots" data-if="colors" data-each="colors"><li data-item style="background: var(--item-color)"></li></ul>',
    plain: '<div class="sheet" data-app="content"></div>',
};

// without: leave a section out of the design. pages: draw one another way.
type Pages = typeof PAGES;
export async function otherPack({ without = [], pages = {} }: { without?: readonly (keyof Pages)[]; pages?: Partial<Pages> } = {}) {
    const drawn = { ...PAGES, ...pages };
    const names = (Object.keys(PAGES) as (keyof typeof PAGES)[]).filter((name) => !without.includes(name));
    const titleOf = (name: string) => (name === 'plain' ? '' : '<h2 data-text="heading"></h2>');
    const body = names.map((name) => `<section data-section="${name}">${titleOf(name)}${drawn[name]}</section>`);
    const texts = Object.fromEntries(names.filter((name) => name !== 'plain').map((name) => [name, { heading }]));
    const { pack, problems } = await compileSmall({ body: body.join(''), json: { texts } });
    if (!pack) throw new Error(problems.map((problem) => JSON.stringify(problem)).join('\n'));
    return pack;
}

const photo = { source: 'media' as const, mediaId: 'clown' };
export const STAY = {
    id: 'stay-1',
    name: 'Ξενοδοχείο',
    address: 'Ρόδος',
    phone: '22410 12345',
    email: 'hi@example.com',
    website: 'https://example.com',
    mapUrl: '',
};
const NOBODY = { phone: '', sms: '', email: '', facebook: '', instagram: '', tiktok: '' };

export const otherSections = (): InvitationSection[] => [
    saved('date'),
    saved('baby', { babyName: 'Άρης', babyMessage: 'Σας περιμένω!', babyPhoto: photo }),
    saved('photo', { photo, imageY: 20 }),
    saved('accommodation', { items: [STAY, { id: 'stay-2', name: '', address: '', phone: '', email: '', website: '', mapUrl: '' }] }),
    saved('faq', {
        items: [
            { id: 'q-1', question: 'Πού θα μείνουμε;', answer: 'Στο ξενοδοχείο.' },
            { id: 'q-2', question: '', answer: '' },
        ],
    }),
    saved('contact', { ...NOBODY, phone: '6900000000', instagram: 'https://instagram.com/aris' }),
];

// What only a wedding has.
export const weddingSections = (): InvitationSection[] => [
    saved('coupleNames', { partnerAName: 'Μαρία', partnerBName: 'Γιάννης' }),
    saved('coupleProfiles', {
        partnerA: { name: 'Μαρία', role: 'Η νύφη', familyLabel: 'Οικογένεια', familyNames: 'Πέτρος & Σοφία', photo },
        partnerB: { name: 'Γιάννης', role: 'Ο γαμπρός', familyLabel: 'Οικογένεια', familyNames: '' },
    }),
    saved('weddingSponsors', {
        sponsors: [
            { id: 'k-1', name: 'Κώστας', photo },
            { id: 'k-2', name: '' },
        ],
    }),
    saved('ourStoryProposal', { block1Body: 'Σε ένα πάρτι.', block2Body: '' }),
    saved('dressCode', { colors: ['#4c5c3a', '#c97b83'] }),
];
