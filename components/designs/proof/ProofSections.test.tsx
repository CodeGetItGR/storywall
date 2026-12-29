import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { type AbstractIntlMessages, NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { otherPack } from '@/components/designs/feed/testOtherSections';
import { DesignProof } from '@/components/designs/proof/DesignProof';
import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { BAPTISM_WORDS, SHARED_WORDS } from '@/components/designs/proof/proofDocument';
import { PROOF_EVENT, type ProofEvent } from '@/components/designs/proof/proofEvent';
import { proofSampleOf } from '@/components/designs/proof/proofSamples';
import { WEDDING_WORDS } from '@/components/designs/proof/proofWedding';
import { GUEST_MESSAGES } from '@/components/designs/proof/proofWords';
import { pickNamespaces } from '@/i18n/publicMessages';
import { compileDesign } from '@/lib/designs/compile/compileDesign';
import { circusFiles, measure } from '@/lib/designs/compile/testDesign';
import { throwStars } from '@/lib/designs/runtime/stars';
import { coverValues } from '@/lib/designs/values/cover';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

vi.mock('@/components/designs/playpenFont', () => ({ playpenSans: { style: { fontFamily: 'Playpen Sans' } } }));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));
vi.mock('@/lib/designs/values/cover', { spy: true });
vi.mock('@/lib/designs/runtime/stars', () => ({ throwStars: vi.fn() }));
// Each test draws the whole circus: on a busy computer that can take longer than the usual 5 seconds.
vi.setConfig({ testTimeout: 20_000 });

let design: ProofDesign;
beforeAll(async () => {
    design = { ...(await compileDesign(circusFiles(), { measure })), urls: {} };
});

class QuietObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', QuietObserver);
    vi.stubGlobal('ResizeObserver', QuietObserver);
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

const draw = ({ lang = 'el', ...props }: Partial<Parameters<typeof DesignProof>[0]> = {}) =>
    render(
        <NextIntlClientProvider locale={lang} messages={{ el, en }[lang]}>
            <DesignProof design={design} lang={lang} still {...props} />
        </NextIntlClientProvider>,
    );
const sections = () => [...document.querySelectorAll('[data-dz-section]')].map((section) => section.getAttribute('data-dz-section'));
const section = (name: string) => document.querySelector<HTMLElement>(`[data-dz-section="${name}"]`)!;

describe('the page of the circus', () => {
    it('has its sections in the order of the designer’s page', () => {
        draw();
        expect(sections()).toEqual([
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
    });

    // The page sends no others.
    it.each(['el', 'en'] as const)('needs only a few of the app’s words for a guest (%s)', async (lang) => {
        const missing = vi.fn();
        const words = { el, en }[lang] as unknown as AbstractIntlMessages;
        render(
            <NextIntlClientProvider locale={lang} messages={pickNamespaces(words, GUEST_MESSAGES)} onError={missing}>
                <DesignProof design={design} lang={lang} still />
            </NextIntlClientProvider>,
        );
        fireEvent.change(within(section('wishes')).getByRole('textbox'), { target: { value: 'Να ζήσεις!' } });
        await act(async () => fireEvent.submit(section('wishes').querySelector('form')!));
        expect(within(section('wishes')).getByText({ el, en }[lang].WishbookPage.wishSentTitle)).toBeTruthy();
        expect(missing).not.toHaveBeenCalled();
    });

    it('can draw some of them alone', () => {
        draw({ sections: ['godparents', 'cover'] });
        expect(sections()).toEqual(['cover', 'godparents']);
    });

    it('gives the cover the event’s name, its moment and a way to the reply', () => {
        draw({ sections: ['cover'] });
        const cover = within(section('cover'));
        expect(cover.getByRole('heading', { level: 1, name: PROOF_EVENT.title })).toBeTruthy();
        expect(section('cover').querySelector('.dz-when')).toHaveTextContent('Κυριακή 9 Μαΐου 2027 8:00 μ.μ.');
        expect(cover.getByRole('link')).toBeTruthy();
        expect(cover.getAllByRole('button')).toHaveLength(3);
    });

    it('says nothing of a moment the event doesn’t have', () => {
        draw({ sections: ['cover'], event: { ...PROOF_EVENT, startAt: null } });
        expect(section('cover').querySelector('.dz-when')).toBeNull();
    });

    it('draws the hosts’ poem line by line, and no cloud without one', () => {
        draw({ sections: ['invitation'] });
        expect(section('invitation').querySelector('.dz-puff p')!.textContent!.split('\n')).toHaveLength(4);
        cleanup();
        draw({ sections: ['invitation'], event: { ...PROOF_EVENT, poem: '' } });
        expect(section('invitation').querySelector('.dz-puff')).toBeNull();
        expect(screen.getAllByRole('button')).toHaveLength(1);
    });
});

// The admin sees every section a design has, also the ones the circus hasn't.
describe('a design with other sections', () => {
    beforeAll(async () => {
        other = { pack: await otherPack(), urls: {} } as ProofDesign;
    });
    let other: ProofDesign;

    it('has the date, the baby, a photo, places to stay, questions, contacts and the sheet, all filled', () => {
        draw({ design: other });
        expect(sections()).toEqual(['cover', 'date', 'baby', 'parents', 'photo', 'stay', 'faq', 'contact', 'rsvp', 'plain']);
        const { babyMessage, faq, photos, stay } = PROOF_EVENT;
        expect(section('date').querySelector('.dz-leaf b')).toHaveTextContent('9');
        expect(within(section('baby')).getByText(babyMessage)).toBeTruthy();
        expect(within(section('baby')).getByRole('img', { name: PROOF_EVENT.title }).getAttribute('src')).toBe(photos[0].url);
        expect(within(section('photo')).getByRole('img').getAttribute('src')).toBe(photos[1].url);
        expect(within(section('stay')).getByText(stay.name)).toBeTruthy();
        expect(within(section('faq')).getByText(faq[1].question)).toBeTruthy();
        expect(within(section('contact')).getAllByRole('link')).toHaveLength(2);
        // On his sheet, with no colour of the app's own behind it.
        const onSheet = section('plain').querySelector<HTMLElement>('.dz-sheet .smd-invitation section')!;
        expect(onSheet.style.backgroundColor).toBe('transparent');
    });

    it('says the app’s own words in the language the admin looks at', () => {
        draw({ design: other, lang: 'en' });
        const { googleCalendar, map, contactPhone } = INVITATION_LABELS.en;
        expect(within(section('date')).getByRole('link', { name: googleCalendar })).toBeTruthy();
        expect(within(section('stay')).getByText(map)).toBeTruthy();
        expect(within(section('contact')).getByRole('link', { name: contactPhone })).toBeTruthy();
    });

    it('has a wedding’s own sections for a design made for weddings', () => {
        const { event, start } = proofSampleOf('WEDDING');
        draw({ design: other, event, start });
        const wedding = ['names', 'couple', 'sponsors', 'story', 'photo', 'dress-code'];
        expect(sections()).toEqual(['cover', 'date', ...wedding, 'stay', 'faq', 'contact', 'rsvp', 'plain']);
        const words = (name: string, selector: string) => [...section(name).querySelectorAll(selector)].map((one) => one.textContent);
        expect(words('names', 'b')).toEqual(['Μαρία', 'Γιάννης']);
        expect(words('couple', '[data-dz-item] i')).toEqual(['Η νύφη', 'Οικογένεια', 'Πέτρος & Σοφία', 'Ο γαμπρός', 'Οικογένεια', 'Νίκος & Ελένη']);
        expect(within(section('couple')).getAllByRole('img')).toHaveLength(2);
        expect(words('sponsors', 'b')).toEqual(['Κώστας', 'Δήμητρα']);
        expect(section('story').querySelectorAll('[data-dz-item]')).toHaveLength(2);
        expect(section('dress-code').querySelectorAll('li')).toHaveLength(5);
        // Each of the two with ways to reach them
        for (const name of ['Νύφη', 'Γαμπρός']) expect(within(section('contact')).getByText(name)).toBeTruthy();
    });

    it('starts its sections with the words that the app starts them with', () => {
        for (const words of [SHARED_WORDS, BAPTISM_WORDS, WEDDING_WORDS]) expect(el.SectionStart.text).toMatchObject(words);
    });

    // There is no event behind it to change, and a tap would call someone or open another page.
    it('shows a host’s view with nothing in it that leaves the page', () => {
        draw({ design: other, editing: true });
        for (const name of ['stay', 'contact']) {
            expect(section(name).querySelectorAll('[data-part="button"], [data-part="icon"]')).toHaveLength(2);
            expect(section(name).querySelector('a[href]:not([inert] *)')).toBeNull();
        }
    });
});

// CurtainOpening.test.tsx has what the curtain itself does.
describe('the curtain before the page', () => {
    beforeEach(() => {
        vi.stubGlobal(
            'Image',
            class {
                onload = () => {};
                set src(_: string) {
                    queueMicrotask(() => this.onload());
                }
            },
        );
    });
    const drawBehindCurtain = (props: Parameters<typeof draw>[0]) => {
        const urls = Object.fromEntries(Object.keys(design.pack!.pictures).map((id) => [id, `/${id}.webp`]));
        draw({ design: { ...design, urls }, sections: ['cover'], opening: true, ...props });
    };
    const words = { el: 'Κυρίες, κύριοι και παιδιά… Πατήστε για να ανοίξετε', en: 'Ladies, gentlemen and children… Tap to open' };
    const curtain = () => document.querySelector('dialog');

    it.each(['el', 'en'] as const)('has the design’s line and the app’s hint (%s)', async (lang) => {
        drawBehindCurtain({ lang });
        expect(await screen.findByRole('button', { name: words[lang] })).toBeTruthy();
        expect(screen.getByRole('button', { name: { el: 'Παράλειψη', en: 'Skip' }[lang] })).toBeTruthy();
    });

    it('gives the page its turn, and the focus once it is gone', async () => {
        drawBehindCurtain({ still: false });
        const tap = await screen.findByRole('button', { name: words.el });
        vi.useFakeTimers();
        fireEvent.click(tap);
        expect(curtain()).not.toBeNull();
        expect(document.activeElement!.contains(section('cover'))).toBe(false);
        act(() => vi.advanceTimersByTime(1700));
        expect(curtain()).toBeNull();
        expect(document.activeElement!.contains(section('cover'))).toBe(true);
        expect(document.activeElement).not.toBe(document.body);
    });

    it('isn’t there for a host who edits, nor where nobody asked for it', () => {
        drawBehindCurtain({ editing: true });
        expect(curtain()).toBeNull();
        cleanup();
        draw({ sections: ['cover'] });
        expect(curtain()).toBeNull();
        expect(document.activeElement).toBe(document.body);
    });
});

describe('the countdown', () => {
    // As they are read aloud: a number is drawn figure by figure beside its text.
    const numbers = () =>
        [...section('countdown').querySelectorAll('.dz-unit')].map((unit) => [
            unit.querySelector('.dz-number .dz_sr')?.textContent,
            unit.querySelector('.dz-word')?.textContent,
        ]);

    it('counts down to the event, each number with the design’s word for it', () => {
        vi.useFakeTimers({ now: Date.parse('2027-05-08T18:58:50+03:00') });
        draw({ sections: ['countdown'] });
        expect(numbers()).toEqual([
            ['1', 'ημέρες'],
            ['01', 'ώρες'],
            ['01', 'λεπτά'],
            ['10', 'δεύτερα'],
        ]);
        cleanup();
        draw({ sections: ['countdown'], lang: 'en' });
        expect(numbers().map(([, word]) => word)).toEqual(['days', 'hours', 'minutes', 'seconds']);
    });

    // Once a second, for as long as the page is open.
    it('draws nothing else again when it ticks', () => {
        vi.useFakeTimers({ now: Date.parse('2027-05-08T18:58:50+03:00') });
        draw();
        const changes = new MutationObserver(() => {});
        changes.observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
        vi.mocked(coverValues).mockClear();
        act(() => vi.advanceTimersByTime(1000));
        const changed = changes.takeRecords().map(({ target }) => target.parentElement?.closest('.dz_text'));
        expect(new Set(changed)).toEqual(new Set([section('countdown').querySelector('.dz_text-seconds')]));
        expect(numbers()[3]).toEqual(['09', 'δεύτερα']);
        expect(coverValues).not.toHaveBeenCalled();
    });

    it('isn’t there while the event has no date', () => {
        draw({ event: { ...PROOF_EVENT, startAt: null } });
        expect(sections()).not.toContain('countdown');
    });
});

describe('the train', () => {
    const wagons = () => [...section('schedule').querySelectorAll<HTMLElement>('.dz_item')];
    const texts = (wagon: HTMLElement) => ['day', 'time', 'title'].map((name) => wagon.querySelector(`.dz_text-${name}`)?.textContent);
    // Figures by name: which of the four looks a wagon has.
    const riders = () => wagons().map((wagon) => within(wagon).getByRole('button').getAttribute('aria-label')?.split(',')[0]);
    const twelve: ProofEvent = {
        ...PROOF_EVENT,
        sessions: Array.from({ length: 12 }, (_, index) => ({
            ...PROOF_EVENT.sessions![0],
            id: `session-${index}`,
            startAt: `2027-05-${index < 7 ? '08' : '09'}T${index + 10}:00:00+03:00`,
        })),
    };

    it('has a wagon for each part of the day, with its hour', () => {
        draw({ sections: ['schedule'] });
        expect(wagons().map(texts)).toEqual([
            [undefined, '20:00', 'Το μυστήριο της βάπτισης'],
            [undefined, '21:00', 'Καλωσόρισμα και φωτογραφίες'],
            [undefined, '21:30', 'Φαγητό και παιχνίδια για παιδιά'],
            [undefined, '23:00', 'Τούρτα, μπαλόνια και χορός'],
        ]);
        expect(riders()).toEqual(['Τίγρης', 'Κλόουν', 'Ελέφαντας', 'Λιοντάρι']);
    });

    it('starts its colours again after the fourth, and says each day once', () => {
        draw({ sections: ['schedule'], event: twelve });
        expect(riders()).toEqual(Array.from({ length: 3 }, () => ['Τίγρης', 'Κλόουν', 'Ελέφαντας', 'Λιοντάρι']).flat());
        const days = wagons().map((wagon) => texts(wagon)[0]);
        expect([days[0], days[7]]).toEqual(['Σάββατο 8 Μαΐου', 'Κυριακή 9 Μαΐου']);
        expect(days.filter(Boolean)).toHaveLength(2);
    });

    it('is one row with its locomotive, read by the heading, with the calendars under it', () => {
        draw({ sections: ['schedule'], lang: 'en' });
        const row = within(section('schedule')).getByRole('group', { name: 'The schedule' });
        expect(within(row).getByRole('img', { name: 'Little train' })).toBeTruthy();
        expect([...row.querySelectorAll('.dz_item')]).toHaveLength(4);
        const calendars = within(section('schedule')).getByRole('group', { name: 'Add to calendar' });
        expect(within(calendars).getAllByRole('link')).toHaveLength(3);
        expect(within(calendars).getAllByRole<HTMLAnchorElement>('link')[0].href).toContain('20270509T170000Z');
    });

    it('marks what is under way, and goes on by itself', () => {
        vi.useFakeTimers({ now: Date.parse('2027-05-09T21:29:30+03:00') });
        draw({ sections: ['schedule'] });
        const under = () => wagons().map((wagon) => wagon.hasAttribute('data-now'));
        expect(under()).toEqual([false, true, false, false]);
        act(() => vi.advanceTimersByTime(60_000));
        expect(under()).toEqual([false, false, true, false]);
    });

    it('isn’t there without a date or a part of the day that has an hour', () => {
        draw({ event: { ...PROOF_EVENT, startAt: null } });
        expect(sections()).not.toContain('schedule');
        cleanup();
        draw({ event: { ...PROOF_EVENT, sessions: PROOF_EVENT.sessions!.map((one) => ({ ...one, startAt: null })) } });
        expect(sections()).not.toContain('schedule');
    });
});

describe('the map cards', () => {
    const cards = () => [...section('places').querySelectorAll<HTMLElement>('.dz_item')];
    const pictureOf = (card: HTMLElement) => within(card).getByRole('img').getAttribute('alt');
    // The sample's sessions, each somewhere else.
    const at = (...places: (string | null)[]): ProofEvent => ({
        ...PROOF_EVENT,
        sessions: PROOF_EVENT.sessions!.slice(0, places.length).map((one, index) => ({ ...one, locationName: places[index] })),
    });

    it('say what is held where, with a way to each place', () => {
        draw({ sections: ['places'] });
        expect(cards().map((card) => within(card).getByRole('heading', { level: 3 }).textContent)).toEqual([
            'Το μυστήριο της βάπτισης',
            'Φαγητό και παιχνίδια για παιδιά',
        ]);
        expect(cards().map((card) => within(card).getByRole('link').getAttribute('aria-label'))).toEqual([
            'Χάρτης, Ξωκλήσι Αγίου Γεωργίου',
            'Χάρτης, Κτήμα Μεγάλη Σκηνή',
        ]);
        expect(cards().map((card) => new URL(within(card).getByRole<HTMLAnchorElement>('link').href).searchParams.get('query'))).toEqual([
            'Ξωκλήσι Αγίου Γεωργίου',
            'Κτήμα Μεγάλη Σκηνή',
        ]);
    });

    it('show the chapel for the ceremony and the party tent anywhere else', () => {
        draw({ sections: ['places'], event: at('Ξωκλήσι', 'Κήπος', 'Κτήμα') });
        expect(cards().map(pictureOf)).toEqual(['Ξωκλήσι με μπλε τρούλο', 'Σκηνή με στρωμένο τραπέζι', 'Σκηνή με στρωμένο τραπέζι']);
    });

    // The event's own place, before it has a schedule.
    it('are named after the place when nothing is said to be held there', () => {
        const location = { name: 'Κτήμα', address: 'Πεύκων 1', mapsUrl: null };
        draw({ sections: ['places'], event: { ...PROOF_EVENT, sessions: null, location } });
        const [card] = cards();
        expect(within(card).getByRole('heading', { level: 3 }).textContent).toBe('Κτήμα');
        expect(within(card).getAllByText('Κτήμα')).toHaveLength(1);
        expect(within(card).getByText('Πεύκων 1')).toBeTruthy();
    });

    it('aren’t there while the event has no place', () => {
        const event = { ...at(null, null), location: { name: null, address: null, mapsUrl: null } };
        draw({ event });
        expect(sections()).not.toContain('places');
    });
});

describe('the album', () => {
    const album = () => within(section('photos'));
    const photos = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `photo-${index}`, url: `/photo-${index}.webp` }));

    it('pegs the hosts’ photos in one row, each with its number, read by the heading', () => {
        draw({ sections: ['photos'] });
        const row = album().getByRole('group', { name: 'Το άλμπουμ μου' });
        const shown = within(row).getAllByRole<HTMLImageElement>('img');
        expect(shown.map(({ alt }) => alt)).toEqual([1, 2, 3, 4].map((number) => `Φωτογραφία ${number} από 4`));
        expect(shown.map((one) => one.getAttribute('src'))).toEqual(PROOF_EVENT.photos.map(({ url }) => url));
    });

    it('has a carousel that hurries, by its name in the guest’s language', () => {
        draw({ sections: ['photos'], lang: 'en' });
        expect(album().getByRole('button', { name: 'Carousel, spins faster' }).dataset.onTap).toBe('faster');
        expect(album().getAllByRole('img')[0].getAttribute('alt')).toBe('Photo 1 of 4');
    });

    it('counts only what it shows: ten of eleven', () => {
        draw({ sections: ['photos'], event: { ...PROOF_EVENT, photos: photos(11) } });
        const shown = [...section('photos').querySelectorAll<HTMLImageElement>('.dz_item img')].map(({ alt }) => alt);
        expect(shown).toEqual(Array.from({ length: 10 }, (_, index) => `Φωτογραφία ${index + 1} από 10`));
    });

    it('shows one photo as well as ten, and isn’t there without any', () => {
        for (const count of [1, 10]) {
            draw({ sections: ['photos'], event: { ...PROOF_EVENT, photos: photos(count) } });
            expect(section('photos').querySelectorAll('.dz_item')).toHaveLength(count);
            cleanup();
        }
        draw({ event: { ...PROOF_EVENT, photos: [] } });
        expect(sections()).not.toContain('photos');
    });
});

describe('the balloon game', () => {
    const game = () => within(section('game'));
    const said = () => section('game').querySelector('.dz-ready > p')!.textContent;
    const tally = () => [...section('game').querySelectorAll('.dz-tally p')].map((one) => one.textContent);
    const balloons = () => game().queryAllByRole('button', { name: 'Μπαλόνι' });

    it('asks how many, with the score and the clock over its sky, in the guest’s language', () => {
        draw({ sections: ['game'] });
        expect([said(), ...tally()]).toEqual(['Πόσα θα προλάβετε;', '0 μπαλόνια', '20']);
        expect(game().getByRole('timer', { name: 'Δευτερόλεπτα που απομένουν: 20' })).toBeTruthy();
        expect(game().getByRole('group', { name: 'Σκάστε τα μπαλόνια!' })).toBeTruthy();
        cleanup();
        draw({ sections: ['game'], lang: 'en' });
        expect([said(), ...tally()]).toEqual(['How many can you pop?', '0 balloons', '20']);
        expect(game().getByRole('timer', { name: 'Seconds left: 20' })).toBeTruthy();
        expect(game().getByRole('button', { name: "Let's play!" })).toBeTruthy();
    });

    // Every balloon is looked up by its name, and jsdom reads all of the design's styles for each.
    it.each([true, false])('sends his five balloons for twenty seconds, and says how many went (movement off: %s)', { timeout: 30_000 }, (still) => {
        vi.useFakeTimers();
        vi.mocked(throwStars).mockClear();
        window.localStorage.clear();
        draw({ sections: ['game'], still });
        fireEvent.click(game().getByRole('button', { name: 'Παίζουμε!' }));
        const colors = new Set<string | null>();
        for (let count = 1; count <= 30; count += 1) {
            while (!balloons().length) act(() => vi.advanceTimersByTime(20));
            const [balloon] = balloons();
            colors.add(within(balloon).getByRole('img', { hidden: true }).getAttribute('alt'));
            fireEvent.pointerDown(balloon);
            expect(tally()[0]).toBe(count === 1 ? '1 μπαλόνι' : `${count} μπαλόνια`);
        }
        expect([...colors].every((color) => /^(Κόκκινο|Πορτοκαλί|Μπλε|Πράσινο|Μοβ) μπαλόνι$/.test(color!))).toBe(true);
        expect(section('game').querySelector('.dz-ready')).toBeNull();
        act(() => vi.advanceTimersByTime(20_000));
        expect([said(), ...tally()]).toEqual(['Σκάσατε 30 μπαλόνια! Νέο ρεκόρ!', '30 μπαλόνια', '0']);
        expect(throwStars).toHaveBeenCalledTimes(still ? 0 : 31);
    });

    // Balloons come and go all the time.
    it('draws nothing else again while it runs', () => {
        vi.useFakeTimers({ now: Date.parse('2027-05-08T18:58:50+03:00') });
        draw({ sections: ['cover', 'game'] });
        vi.mocked(coverValues).mockClear();
        fireEvent.click(game().getByRole('button', { name: 'Παίζουμε!' }));
        act(() => vi.advanceTimersByTime(5000));
        expect(balloons().length).toBeGreaterThan(2);
        expect(coverValues).not.toHaveBeenCalled();
    });
});

describe('the wishes', () => {
    const wishes = () => within(section('wishes'));
    const balloons = () => [...section('wishes').querySelectorAll<HTMLElement>('.dz_item')];
    const texts = () => balloons().map((one) => ['text', 'author'].map((name) => one.querySelector(`.dz_text-${name}`)?.textContent));
    // Which of the five a wish floats on.
    const colours = () => balloons().map((one) => one.querySelector('img')!.getAttribute('alt')!.split(' ')[0]);
    const send = async (message: string) => {
        fireEvent.change(wishes().getByRole('textbox'), { target: { value: message } });
        await act(async () => void fireEvent.click(wishes().getByRole('button')));
    };

    it('float on his four balloons, in one row that is read by the heading', () => {
        draw({ sections: ['wishes'] });
        expect(texts()).toEqual(PROOF_EVENT.wishes.map(({ message, guestName }) => [message, guestName]));
        expect(colours()).toEqual(['Μπλε', 'Πράσινο', 'Μοβ', 'Πορτοκαλί']);
        expect(wishes().getByRole('group', { name: 'Μια ευχή στον ουρανό' }).querySelectorAll('.dz_item')).toHaveLength(4);
    });

    it('are written in the app’s own words, in the guest’s language', () => {
        draw({ sections: ['wishes'] });
        expect(wishes().getByRole<HTMLTextAreaElement>('textbox', { name: 'Το μήνυμά σας' }).placeholder).toBe('Γράψτε την ευχή σας…');
        expect(wishes().getByRole('button', { name: 'Προσθήκη μηνύματος' })).toBeTruthy();
        cleanup();
        draw({ sections: ['wishes'], lang: 'en' });
        expect(wishes().getByRole<HTMLTextAreaElement>('textbox', { name: 'Your message' }).placeholder).toBe('Write your wish…');
    });

    it('get one more in front, and the others keep their colours', async () => {
        draw({ sections: ['wishes'] });
        const before = colours();
        await send('Να ζήσεις!');
        expect(texts()[0]).toEqual(['Να ζήσεις!', undefined]);
        expect(colours()).toEqual(['Κόκκινο', ...before]);
        expect(wishes().getByRole('status')).toHaveTextContent('Το μήνυμά σας στάλθηκε');
    });

    it('are five at most: the oldest makes room for the sixth', async () => {
        draw({ sections: ['wishes'] });
        await send('Πρώτη');
        await send('Δεύτερη');
        expect(texts().map(([text]) => text)).toEqual(['Δεύτερη', 'Πρώτη', ...PROOF_EVENT.wishes.slice(0, 3).map(({ message }) => message)]);
        expect(new Set(colours()).size).toBe(5);
    });

    // jsdom moves nothing, so the way up is over as soon as it begins (runtime/arrive.test.ts has the waiting).
    it.each([true, false])('mark the new one only until it has arrived (movement off: %s)', async (still) => {
        vi.useFakeTimers();
        vi.mocked(throwStars).mockClear();
        const lost: Node[] = [];
        draw({ sections: ['wishes'], still });
        const marks = new MutationObserver((all) => lost.push(...all.filter(({ oldValue }) => oldValue === '').map(({ target }) => target)));
        marks.observe(section('wishes'), { subtree: true, attributeFilter: ['data-new'], attributeOldValue: true });
        await send('Να ζήσεις!');
        expect(section('wishes').querySelector('[data-new]')).toBeNull();
        expect(new Set(lost)).toEqual(new Set([balloons()[0]]));
        // The circus throws its stars 1.5 seconds after it left.
        act(() => vi.advanceTimersByTime(1499));
        expect(throwStars).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(1));
        expect(vi.mocked(throwStars).mock.calls).toEqual(still ? [] : [[balloons()[0]]]);
        marks.disconnect();
    });

    it('each finish their own way up when a second is sent before the first has arrived', async () => {
        vi.useFakeTimers();
        vi.mocked(throwStars).mockClear();
        // Every new one rises until it is told to end.
        const ends = new Map<Element, () => void>();
        HTMLElement.prototype.getAnimations = function rising() {
            if (this.dataset.new === undefined) return [];
            const finished = new Promise<void>((resolve) => ends.set(this, resolve));
            return [{ effect: { getComputedTiming: () => ({ endTime: 1700 }) }, finished, finish() {} } as unknown as Animation];
        };
        draw({ sections: ['wishes'], still: false });
        await send('Πρώτη');
        const [first] = balloons();
        act(() => vi.advanceTimersByTime(600));
        await send('Δεύτερη');
        const [second] = balloons();
        expect(balloons()[1]).toBe(first);
        expect([first, second].map((one) => one.hasAttribute('data-new'))).toEqual([true, true]);
        act(() => vi.advanceTimersByTime(900));
        expect(vi.mocked(throwStars).mock.calls).toEqual([[first]]);
        await act(async () => ends.get(first)!());
        expect([first, second].map((one) => one.hasAttribute('data-new'))).toEqual([false, true]);
        act(() => vi.advanceTimersByTime(600));
        expect(vi.mocked(throwStars).mock.calls).toEqual([[first], [second]]);
        await act(async () => ends.get(second)!());
        // And one that has arrived doesn't rise again with the next.
        await send('Τρίτη');
        expect(balloons().map((one) => one.hasAttribute('data-new'))).toEqual([true, false, false, false, false]);
        delete (HTMLElement.prototype as Partial<HTMLElement>).getAnimations;
    });

    it('go in whole, however long', async () => {
        const long = 'Να ζήσεις! '.repeat(28).trim();
        draw({ sections: ['wishes'] });
        await send(long);
        expect(texts()[0][0]).toBe(long);
    });

    it('leave the form alone when there is none yet', async () => {
        draw({ sections: ['wishes'], event: { ...PROOF_EVENT, wishes: [] } });
        expect(balloons()).toEqual([]);
        expect(section('wishes').querySelector('.dz_scroll')).toBeNull();
        await send('Η πρώτη');
        expect(texts()).toEqual([['Η πρώτη', undefined]]);
        expect(section('wishes').querySelector('[data-new]')).toBeNull();
    });

    it('have no form for the hosts, and no section without a wish', () => {
        draw({ sections: ['wishes'], editing: true });
        expect(balloons()).toHaveLength(4);
        expect(wishes().queryByRole('textbox')).toBeNull();
        cleanup();
        draw({ editing: true, event: { ...PROOF_EVENT, wishes: [] } });
        expect(sections()).not.toContain('wishes');
    });
});

describe('the reply', () => {
    const labels = INVITATION_LABELS.el;
    const reply = () => within(section('rsvp'));
    const withRsvp = (rsvp: ProofEvent['rsvp']) => ({ ...PROOF_EVENT, rsvp });
    const scrolled = vi.fn();
    beforeEach(() => {
        scrolled.mockClear();
        HTMLElement.prototype.scrollIntoView = scrolled;
    });
    afterEach(() => delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView);

    it('asks as every invitation does, thanks, and sends nothing', async () => {
        const ask = vi.spyOn(globalThis, 'fetch');
        draw({ sections: ['rsvp'] });
        expect(reply().getByRole('heading', { name: 'Σας κρατάμε θέση;' })).toBeTruthy();
        expect(reply().queryByText(/Απαντήστε έως/)).toBeNull();
        fireEvent.change(reply().getByLabelText(labels.rsvpName), { target: { value: 'Μαρία' } });
        fireEvent.change(reply().getByLabelText(labels.rsvpPhone), { target: { value: '6900000000' } });
        await act(async () => void fireEvent.click(reply().getByRole('button', { name: labels.rsvpSubmit })));
        expect(reply().getByRole('img', { name: labels.rsvpThanks })).toBe(document.activeElement);
        expect(ask).not.toHaveBeenCalled();
        ask.mockRestore();
    });

    it('says by when, and asks for each part of the day that has replies', () => {
        const sessions = PROOF_EVENT.sessions!.slice(0, 3).map(({ id, title, startAt }) => ({ id, title, startAt }));
        draw({ sections: ['rsvp'], event: withRsvp({ deadline: '2027-04-30T21:30:00Z', sessions }) });
        // On the event's own clock it is past midnight.
        expect(reply().getByText('Απαντήστε έως 1 Μαΐου')).toBeTruthy();
        expect(reply().getAllByRole('radiogroup')).toHaveLength(4);
        expect(reply().getByRole('radiogroup', { name: /Το μυστήριο της βάπτισης/ })).toHaveTextContent('20:00');
    });

    it('is where the cover’s button leads', () => {
        draw({ sections: ['cover', 'rsvp'] });
        fireEvent.click(within(section('cover')).getByRole('link'));
        expect(document.activeElement).toBe(section('rsvp'));
        // Without a name of its own a screen reader says every word in it.
        expect(section('rsvp')).toHaveAccessibleName('Σας κρατάμε θέση;');
        expect(scrolled.mock.contexts).toEqual([section('rsvp')]);
    });
});

describe('the gift', () => {
    const box = () => within(section('gift')).getByRole('button', { name: 'Άνοιγμα δώρου' });
    const details = () => document.getElementById(box().getAttribute('aria-controls')!)!;

    it('opens on a tap and shows where to send a gift', () => {
        draw({ sections: ['gift'] });
        expect([box().getAttribute('aria-expanded'), details().hasAttribute('data-open')]).toEqual(['false', false]);
        fireEvent.click(box());
        expect([box().getAttribute('aria-expanded'), details().hasAttribute('data-open')]).toEqual(['true', true]);
        const { holder, bank, iban } = PROOF_EVENT.gift;
        for (const line of [holder, bank, iban]) expect(within(details()).getByText(line)).toBeTruthy();
        expect(within(details()).getByRole('button', { name: 'Αντιγραφή' })).toBeTruthy();
    });

    it('is open for the hosts while they edit', () => {
        draw({ sections: ['gift'], editing: true });
        expect(details().hasAttribute('data-open')).toBe(true);
    });

    it('isn’t there without an account', () => {
        draw({ event: { ...PROOF_EVENT, gift: { ...PROOF_EVENT.gift, iban: ' ' } } });
        expect(sections()).not.toContain('gift');
    });
});
