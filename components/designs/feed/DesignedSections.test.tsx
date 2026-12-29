import { cleanup, screen, within } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { circusEvent, circusLayout, saved, savedModule } from '@/components/designs/feed/designedFeedData';
import { designServer, drawDesigned, drawnSections, sectionOf, stubBrowser } from '@/components/designs/feed/testDesignedFeed';
import { otherPack, otherSections, STAY } from '@/components/designs/feed/testOtherSections';
import type { DesignPack } from '@/lib/designs/format';
import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import type { InvitationSection } from '@/lib/invitation/sections';

// What a guest sees of the sections the circus has none of: the date, the baby, a photo, places to stay, questions and
// ways to reach the hosts. And the sheet a design has under whatever it doesn't draw.

vi.mock('@/components/designs/playpenFont', () => ({ playpenSans: { variable: 'playpen' } }));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: 'fonts' }));
vi.mock('next/navigation', () => ({
    usePathname: () => '/events/evt-circus/feed',
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => ({ push() {}, replace() {}, refresh() {}, prefetch() {} }),
}));
vi.mock('@sentry/nextjs', async () => ({ ErrorBoundary: (await import('@sentry/react')).ErrorBoundary, captureException: vi.fn() }));
vi.setConfig({ testTimeout: 30_000 });

let pack: DesignPack;
beforeAll(async () => {
    designServer.listen({ onUnhandledRequest: 'bypass' });
    pack = await otherPack();
});
afterAll(() => designServer.close());
beforeEach(() => stubBrowser());
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const draw = (sections: InvitationSection[], more: Parameters<typeof drawDesigned>[0] = {}) =>
    drawDesigned({ layout: circusLayout(sections, pack), rsvp: null, ...more });
const inside = (name: string) => within(sectionOf(name)!);
const text = (name: string, selector: string) => sectionOf(name)!.querySelector(selector)?.textContent;
const labels = INVITATION_LABELS.el;

describe('the sections of a design', () => {
    it('are drawn in the order they are saved', () => {
        draw(otherSections());
        expect(drawnSections()).toEqual(['cover', 'date', 'baby', 'photo', 'stay', 'faq', 'contact']);
    });

    // «Τίτλος» is the design's heading: none of them was touched by the host.
    it.each(['date', 'baby', 'photo', 'stay', 'faq', 'contact'])('say the design’s heading over the %s', (name) => {
        draw(otherSections());
        expect(text(name, 'h2')).toBe('Τίτλος');
    });
});

describe('the date', () => {
    it('is the event’s, in pieces and in a line, with a guest’s calendar', () => {
        draw([saved('date')]);
        expect(['.dz-leaf b', '.dz-full'].map((selector) => text('date', selector))).toEqual(['9', 'Κυριακή 9 Μαΐου 2027']);
        expect(text('date', '.dz-hour')).toContain('20:00');
        expect(inside('date').getByRole('link', { name: labels.googleCalendar })).toBeInTheDocument();
    });
});

describe('the baby and the photo', () => {
    it('have their photos, with real alt texts and the part the host chose', () => {
        draw(otherSections());
        expect(inside('baby').getByRole('img', { name: 'Άρης' })).toHaveAttribute('src', '/design-proof/photos/clown.webp');
        expect(inside('photo').getByRole('img', { name: labels.eventPhotoAlt })).toHaveStyle({ objectPosition: '50% 20%' });
        expect(sectionOf('photo')!.querySelector('.dz-instead')).toBeNull();
    });

    it('leave out what the host hasn’t given', () => {
        draw([saved('baby', { babyName: 'Άρης', babyMessage: '' })]);
        expect(sectionOf('baby')!.querySelector('.dz-face, .dz-says')).toBeNull();
        expect(sectionOf('baby')!.querySelector('button')).toBeNull();
    });
});

describe('the places to stay', () => {
    it('can be called, written to, opened on a map and visited, and an empty one isn’t there', () => {
        draw([saved('accommodation', { items: (otherSections()[3] as { data: { items: object[] } }).data.items })]);
        expect(sectionOf('stay')!.querySelectorAll('.dz_item')).toHaveLength(1);
        const stay = inside('stay');
        expect(stay.getByRole('link', { name: STAY.phone })).toHaveAttribute('href', 'tel:2241012345');
        expect(stay.getByRole('link', { name: STAY.email })).toHaveAttribute('href', 'mailto:hi@example.com');
        expect(stay.getByRole('link', { name: `${labels.website}, ${STAY.name}` })).toHaveAttribute('href', 'https://example.com');
        expect(stay.getByRole('link', { name: `${labels.map}, ${STAY.name}` }).getAttribute('href')).toContain('google.com/maps');
    });

    it('have no empty space for ways nobody gave, and no link for what isn’t one number', () => {
        const nothing = { phone: '', email: '', website: '', mapUrl: '', address: '' };
        draw([
            saved('accommodation', {
                items: [
                    { ...STAY, ...nothing, id: 'a', name: '', address: 'Ρόδος' },
                    { ...STAY, id: 'b', phone: '22410 12345 / 6900000000', email: '', website: '' },
                ],
            }),
        ]);
        const [first, second] = sectionOf('stay')!.querySelectorAll<HTMLElement>('.dz_item');
        expect(within(first).getAllByRole('link')).toHaveLength(1);
        expect(within(second).getByText('22410 12345 / 6900000000').closest('a')).toBeNull();
    });
});

describe('the questions', () => {
    it('have their answers, and one without words isn’t there', () => {
        draw(otherSections());
        expect(sectionOf('faq')!.querySelectorAll('.dz_item')).toHaveLength(1);
        expect(inside('faq').getByText('Πού θα μείνουμε;')).toBeInTheDocument();
        expect(inside('faq').getByText('Στο ξενοδοχείο.')).toBeInTheDocument();
    });
});

describe('the ways to reach the hosts', () => {
    it('are the ones they gave', () => {
        draw(otherSections());
        const links = inside('contact').getAllByRole('link');
        expect(links.map((link) => [link.getAttribute('aria-label'), link.getAttribute('href')])).toEqual([
            [labels.contactPhone, 'tel:6900000000'],
            [labels.contactInstagram, 'https://instagram.com/aris'],
        ]);
        links.forEach((link) => expect(link).toHaveAttribute('data-part', 'icon'));
    });

    it('say whose they are for a couple, and leave out whoever has none', () => {
        const nobody = { phone: '', sms: '', email: '', facebook: '', instagram: '', tiktok: '' };
        draw([saved('coupleContact', { partnerA: { ...nobody, name: 'Άννα', phone: '6900000000' }, partnerB: { ...nobody, name: '' } })]);
        expect(sectionOf('contact')!.querySelectorAll('.dz_item')).toHaveLength(1);
        expect(inside('contact').getByRole('link', { name: `${labels.contactPhone}, Άννα` })).toBeInTheDocument();
    });
});

// Nothing filled in yet: a host reads what goes there, as on any other theme (KAN-294), and nobody else does.
describe('what the host left empty', () => {
    const empty = () => [
        saved('baby', { babyName: '', babyMessage: '' }),
        saved('accommodation', { items: [{ ...STAY, name: '', address: '', phone: '', email: '', website: '' }] }),
        saved('faq', { items: [{ id: 'q-1', question: '', answer: '' }] }),
        saved('contact'),
        saved('parentsPhoto'),
    ];
    // An older event has none.
    const event = { ...circusEvent(), createdAt: EVERY_SECTION_SINCE };
    const hints = (name: string) => [...sectionOf(name)!.querySelectorAll('.smd-text-hint')].map((hint) => hint.textContent);

    it('has its hints on the host’s own page', () => {
        draw(empty(), { as: 'host', event });
        // A name and a few words, a name with an address, phone and email, a question with its answer, a phone, two parents.
        expect(['baby', 'stay', 'faq', 'contact', 'parents'].map((name) => hints(name).length)).toEqual([2, 4, 2, 1, 2]);
        expect(hints('baby').every(Boolean)).toBe(true);
        // Its place is there for the words, as the design drew it.
        expect(sectionOf('baby')!.querySelector('.dz-says .smd-text-hint')).not.toBeNull();
        expect(document.querySelector('[contenteditable]')).toBeNull();
    });

    it('is read by no guest', () => {
        draw(empty(), { event });
        expect(drawnSections()).toEqual(['cover']);
        expect(document.querySelector('.smd-text-hint')).toBeNull();
    });
});

describe('the sheet under what a design has no look for', () => {
    const dress = () => saved('dressCode');

    it('holds the app’s own drawing, which keeps the section’s id', () => {
        draw([dress()]);
        expect(drawnSections()).toEqual(['cover', 'plain']);
        const sheet = sectionOf('plain')!;
        expect(sheet).not.toHaveAttribute('data-section-id');
        expect(sheet.querySelector('.dz-sheet .smd-invitation [data-section-id="dressCode"]')).not.toBeNull();
        expect(screen.getByText('Dress Code')).toBeInTheDocument();
    });

    it('is the app’s own when the design has none', async () => {
        const bare = await otherPack({ without: ['plain'] });
        drawDesigned({ layout: circusLayout([dress()], bare), rsvp: null });
        expect(drawnSections()).toEqual(['cover']);
        expect(document.querySelector('.dz_between .smd-invitation')).not.toBeNull();
    });

    it('is also under a block of the app’s that the design leaves to it', () => {
        draw([savedModule('schedule')]);
        expect(drawnSections()).toEqual(['cover', 'plain']);
        expect(inside('plain').getByText('Το μυστήριο της βάπτισης')).toBeInTheDocument();
    });
});
