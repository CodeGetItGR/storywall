import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { circusEvent, circusLayout, saved } from '@/components/designs/feed/designedFeedData';
import { aroundDesigned, designServer, sectionOf, stubBrowser } from '@/components/designs/feed/testDesignedFeed';
import { otherPack, otherSections, weddingSections } from '@/components/designs/feed/testOtherSections';
import { emptyText, typeInto } from '@/components/designs/testTyping';
import { FeedEditTop } from '@/components/feed/edit/FeedEditTop';
import type { DesignPack } from '@/lib/designs/format';
import { designSectionFor } from '@/lib/designs/sectionFor';
import { feedLayoutKeys } from '@/lib/feedLayout';
import type { InvitationDocument } from '@/lib/invitation/document';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import type { NewSectionType } from '@/lib/invitation/newSection';
import { type InvitationSection, isFeedModeSectionType, isFeedSectionType, SECTION_TYPES } from '@/lib/invitation/sections';
import el from '@/messages/el.json';

// A host's edit mode with the sections the circus has none of (testOtherSections), and with every kind there is.

vi.hoisted(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'http://api.test';
});
vi.mock('@/components/designs/playpenFont', () => ({ playpenSans: { variable: 'playpen', className: 'playpen' } }));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: 'fonts' }));
vi.mock('next/navigation', () => ({
    usePathname: () => '/events/evt-circus/feed',
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => ({ push() {}, replace() {}, refresh() {}, prefetch() {} }),
}));
vi.mock('@sentry/nextjs', async () => ({ ErrorBoundary: (await import('@sentry/react')).ErrorBoundary, captureException: vi.fn() }));
vi.setConfig({ testTimeout: 60_000 });

const sent: InvitationDocument[] = [];
let pack: DesignPack;
beforeAll(async () => {
    designServer.listen({ onUnhandledRequest: 'bypass' });
    pack = await otherPack();
});
afterAll(() => designServer.close());
beforeEach(() => {
    stubBrowser();
    sent.length = 0;
    designServer.use(
        http.get('*/api/invitation-*', () => HttpResponse.json([])),
        http.put('*/feed-layout', async ({ request }) => {
            sent.push(((await request.json()) as { document: InvitationDocument }).document);
            return HttpResponse.json({ revision: 2, updatedAt: '2026-12-28T10:05:00Z' });
        }),
    );
});
afterEach(() => {
    cleanup();
    designServer.resetHandlers();
    vi.unstubAllGlobals();
});

async function edit(sections: InvitationSection[]) {
    const event = circusEvent();
    const { client, wrap } = aroundDesigned({ as: 'host', event, lang: 'el', isLoading: false });
    client.setQueryData(feedLayoutKeys.detail(event.id), circusLayout(sections, pack));
    const cover = <h1>The app&apos;s own cover</h1>;
    render(wrap(<FeedEditTop event={event} scope="all" guest={{ cover, rsvp: null }} cover={cover} rsvp={null} onDone={vi.fn()} />));
    await waitFor(() => expect(document.querySelector('.dz_page')).not.toBeNull());
}
const blockOf = (id: string) => document.querySelector<HTMLElement>(`[data-editor-section="${id}"]`)!;
const inside = (name: string) => within(sectionOf(name)!);
const typeOver = async (box: Promise<HTMLElement>, words: string) => {
    const field = await box;
    emptyText(field);
    typeInto(field, words);
    fireEvent.keyDown(field, { key: 'Escape' });
};
const textBox = () => screen.findByRole('textbox', { name: 'Κείμενο' });
async function save(): Promise<InvitationDocument> {
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Αποθήκευση' })));
    await waitFor(() => expect(sent).toHaveLength(1));
    return sent[0];
}
const dataOf = (document: InvitationDocument, type: InvitationSection['type']) => document.sections.find((section) => section.type === type)!.data;
const labels = INVITATION_LABELS.el;

describe('typing in place', () => {
    it('saves a question and the baby’s words', async () => {
        await edit(otherSections());
        fireEvent.click(inside('faq').getByRole('button', { name: 'Πού θα μείνουμε;' }));
        await typeOver(textBox(), 'Πού παρκάρω;');
        fireEvent.click(inside('baby').getByRole('button', { name: 'Σας περιμένω!' }));
        await typeOver(textBox(), 'Ελάτε!');
        const document = await save();
        expect(dataOf(document, 'faq')).toMatchObject({ items: [{ question: 'Πού παρκάρω;', answer: 'Στο ξενοδοχείο.' }, { question: '' }] });
        expect(dataOf(document, 'baby')).toMatchObject({ babyMessage: 'Ελάτε!' });
    });

    it('has a place for everything a new item can hold', async () => {
        await edit(otherSections());
        // One question and one place to stay have nothing in them yet.
        expect(sectionOf('faq')!.querySelectorAll('.dz_item')).toHaveLength(2);
        const [, empty] = sectionOf('stay')!.querySelectorAll<HTMLElement>('.dz_item');
        expect(empty.querySelectorAll('[data-part="link"]')).toHaveLength(2);
        expect(empty.querySelectorAll('[data-part="button"]')).toHaveLength(2);
    });
});

// On a theme they follow the style group of their section. A design has none, so each is styled like any other text.
describe('the look of a question', () => {
    it('is the host’s to change', async () => {
        await edit(otherSections());
        fireEvent.click(inside('faq').getByRole('button', { name: 'Πού θα μείνουμε;' }));
        await textBox();
        fireEvent.change(screen.getByRole('combobox', { name: el.InvitationEditor.fontSize }), { target: { value: '32' } });
        expect(sectionOf('faq')!.querySelector<HTMLElement>('.dz_text-question')!.style.fontSize).not.toBe('');
        const { sections } = await save();
        expect(sections.find(({ type }) => type === 'faq')!.textStyles).toEqual({ 'items.q-1.question': { size: 32 } });
    });
});

describe('the host’s links', () => {
    it('open their own fields and lead nowhere', async () => {
        await edit(otherSections());
        for (const name of ['stay', 'contact', 'date']) expect(sectionOf(name)!.querySelector('a[href]:not([inert] *)')).toBeNull();
        // Every way there is, the ones without an address in grey.
        expect(sectionOf('contact')!.querySelectorAll('[data-part="icon"]')).toHaveLength(6);
        expect(sectionOf('contact')!.querySelectorAll('[data-part="icon"][data-empty]')).toHaveLength(4);
        fireEvent.click(inside('contact').getByRole('button', { name: labels.contactPhone }));
        const field = await screen.findByDisplayValue('6900000000');
        fireEvent.change(field, { target: { value: '6911111111' } });
        fireEvent.blur(field);
        expect(dataOf(await save(), 'contact')).toMatchObject({ phone: '6911111111' });
    });
});

describe('the host’s photos', () => {
    const camera = (name: string) => sectionOf(name)!.querySelectorAll('.dz_photo-tools button, .dz_photo-place button');

    it('have their camera on the photo, and on what the design draws without one', async () => {
        await edit([saved('photo'), saved('baby'), saved('parentsPhoto')]);
        // Drawn in the photo's place by the design itself
        expect(sectionOf('photo')!.querySelector('.dz-instead .dz_photo-tools button')).not.toBeNull();
        expect(sectionOf('photo')!.querySelector('.dz-print')).toBeNull();
        expect(sectionOf('parents')!.querySelectorAll('.dz-instead .dz_photo-tools button')).toHaveLength(2);
        // Nothing drawn there: the empty place itself
        expect(sectionOf('baby')!.querySelector('.dz-face .dz_photo-tools button')).not.toBeNull();
        cleanup();
        await edit(otherSections());
        for (const name of ['photo', 'baby']) expect(camera(name).length).toBeGreaterThan(0);
        expect(sectionOf('photo')!.querySelector('.dz-instead')).toBeNull();
    });

    const FACE = '<h3 data-text="name"></h3><div class="face" data-photo="photo"></div>';
    const ICON = '<div class="instead" data-unless="photo"><i></i></div>';
    const editBaby = async (baby: string, data?: object) => {
        const usual = pack;
        pack = await otherPack({ pages: { baby } });
        await edit([saved('baby', data)]).finally(() => (pack = usual));
        return camera('baby');
    };

    // What stands there without a photo may hold words, or not be there itself.
    it.each([
        ['a letter of the name', FACE + '<span class="instead" data-unless="photo" data-text="name"></span>'],
        ['a drawing with other conditions around it', `${FACE}<div data-if="message"><p data-text="message"></p>${ICON}</div>`],
        ['a drawing that shows with a message alone', FACE + ICON.replace('data-unless', 'data-if="message" data-unless')],
    ])('are in their own place beside %s', async (_, baby) => {
        expect((await editBaby(baby)).length).toBeGreaterThan(0);
        expect(sectionOf('baby')!.querySelector('.dz-face .dz_photo-tools button')).not.toBeNull();
    });

    it('have a camera that is read aloud, also on what only decorates the page', async () => {
        const [button] = await editBaby(FACE + ICON.replace('data-unless', 'data-decor data-unless'));
        expect(button.closest('.dz-instead')).not.toBeNull();
        expect(button.closest('[aria-hidden]')).toBeNull();
    });

    it('have no button of the host’s in a button of the design', async () => {
        const inButton = (inside: string) => `<button class="tap" data-on-tap="wiggle"><b data-text="name"></b>${inside}</button>`;
        for (const data of [undefined, { babyName: 'Άρης', babyPhoto: { source: 'media', mediaId: 'clown' } }]) {
            const tools = await editBaby(inButton('<i class="face" data-photo="photo"></i>' + ICON), data);
            expect(tools.length).toBeGreaterThan(0);
            expect(document.querySelector('button button')).toBeNull();
            cleanup();
        }
    });
});

// The couple, the best men, the story and what to wear.
describe('a wedding', () => {
    it('saves what the host types in the names, the couple and the story', async () => {
        await edit(weddingSections());
        fireEvent.click(inside('names').getByRole('button', { name: 'Γιάννης' }));
        await typeOver(textBox(), 'Νίκος');
        fireEvent.click(inside('couple').getByRole('button', { name: 'Πέτρος & Σοφία' }));
        await typeOver(textBox(), 'Σταύρος & Σέβη');
        fireEvent.click(inside('story').getByRole('button', { name: 'Σε ένα πάρτι.' }));
        await typeOver(textBox(), 'Στο σχολείο.');
        const document = await save();
        expect(dataOf(document, 'coupleNames')).toEqual({ partnerAName: 'Μαρία', partnerBName: 'Νίκος' });
        expect(dataOf(document, 'coupleProfiles')).toMatchObject({ partnerA: { familyNames: 'Σταύρος & Σέβη' }, partnerB: { familyNames: '' } });
        expect(dataOf(document, 'ourStoryProposal')).toMatchObject({ block1Body: 'Στο σχολείο.', block2Body: '' });
    });

    // Also what guests don't see yet: a family without names, a best man and a story that aren't written.
    it('has a place for everything there is to fill in', async () => {
        await edit(weddingSections());
        const places = (name: string) => sectionOf(name)!.querySelectorAll('[data-dz-item]').length;
        expect(['couple', 'sponsors', 'story'].map(places)).toEqual([2, 2, 2]);
        expect(sectionOf('couple')!.querySelectorAll('.dz_text-familyLabel')).toHaveLength(2);
    });

    it('has a camera for each of the couple and of the best men', async () => {
        await edit(weddingSections());
        const cameras = (name: string) => sectionOf(name)!.querySelectorAll('.dz_photo-tools button').length;
        expect(cameras('couple')).toBeGreaterThan(1);
        expect(cameras('sponsors')).toBeGreaterThan(1);
        expect(sectionOf('couple')!.querySelector('.dz-second .dz-instead .dz_photo-tools button')).not.toBeNull();
    });

    it('lets the host choose the colours, which the design paints at once', async () => {
        await edit(weddingSections());
        fireEvent.click(blockOf('dressCode'));
        fireEvent.click(await screen.findByRole('button', { name: 'Ρυθμίσεις ενότητας' }));
        const sheet = within(await screen.findByRole('dialog'));
        fireEvent.click(sheet.getByRole('button', { name: el.InvitationEditor.sectionSettings.removeColor.replace('{color}', '#4c5c3a') }));
        const colours = [...sectionOf('dress-code')!.querySelectorAll('li')].map((one) => one.style.getPropertyValue('--item-color'));
        expect(colours).toEqual(['#c97b83']);
    });
});

// Nothing a host wrote is lost: every kind of section there is stands in the design's own look or on its sheet.
describe('every kind of section', () => {
    // The rest are the page's own (its cover and reply, what a tool of the event fills, the theme's frame) and the feed's.
    const APART = ['feedModule', 'footer', 'photoFrame'];
    const apart = (type: InvitationSection['type']) => isFeedSectionType(type) || isFeedModeSectionType(type) || APART.includes(type);
    const kinds = SECTION_TYPES.filter((type) => !apart(type)) as NewSectionType[];
    // Without one of these the design leaves its section to the sheet too.
    const WITHOUT = ['invitation', 'countdown', 'places', 'game', 'photos', 'gift', 'godparents'];

    it.each(kinds)('%s', async (type) => {
        const section = saved(type);
        await edit([section]);
        const own = designSectionFor(section);
        const expected = own && !WITHOUT.includes(own) ? own : 'plain';
        const block = blockOf(section.id);
        expect(block.querySelector('[data-dz-section]')?.getAttribute('data-dz-section')).toBe(expected);
        if (expected === 'plain') expect(block.querySelector('.dz-sheet .smd-invitation')).not.toBeNull();
    });
});
