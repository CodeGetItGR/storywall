import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { circusEvent, circusLayout, circusSections, saved } from '@/components/designs/feed/designedFeedData';
import { aroundDesigned, designServer, drawDesigned, drawnSections, sectionOf, stubBrowser } from '@/components/designs/feed/testDesignedFeed';
import { emptyText, typeInto } from '@/components/designs/testTyping';
import { FeedEditTop } from '@/components/feed/edit/FeedEditTop';
import type { FeedLayoutDto } from '@/lib/api/types';
import { feedLayoutKeys } from '@/lib/feedLayout';
import { type InvitationDocument, invitationDocumentSchema } from '@/lib/invitation/document';
import type { InvitationSection } from '@/lib/invitation/sections';

// A host's edit mode on an invitation with a design made of files (KAN-363), with the real page, editor and Save.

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
beforeAll(() => designServer.listen({ onUnhandledRequest: 'bypass' }));
afterAll(() => designServer.close());

const sent: { layouts: { document: InvitationDocument }[]; wishes: number } = { layouts: [], wishes: 0 };
beforeEach(() => {
    stubBrowser();
    sent.layouts = [];
    sent.wishes = 0;
    designServer.use(
        http.get('*/api/invitation-*', () => HttpResponse.json([])),
        http.put('*/feed-layout', async ({ request }) => {
            sent.layouts.push((await request.json()) as { document: InvitationDocument });
            return HttpResponse.json({ revision: 2, updatedAt: '2026-12-28T10:05:00Z' });
        }),
        http.post('*/wishbook', () => {
            sent.wishes += 1;
            return HttpResponse.json({}, { status: 201 });
        }),
    );
});
afterEach(() => {
    cleanup();
    designServer.resetHandlers();
    vi.unstubAllGlobals();
});

const EVENT = circusEvent();
const onDone = vi.fn();

// The design's code is loaded the first time one is edited; from then on it is there at once.
beforeAll(async () => {
    stubBrowser();
    edit();
    await waitFor(() => expect(document.querySelector('.dz_page')).not.toBeNull());
    cleanup();
});

function edit(layout: FeedLayoutDto = circusLayout(), rsvp: ReactNode = <p>The reply</p>, event = EVENT) {
    const { client, wrap } = aroundDesigned({ as: 'host', event, lang: 'el', isLoading: false });
    client.setQueryData(feedLayoutKeys.detail(event.id), layout);
    const cover = <h1>The app&apos;s own cover</h1>;
    return render(
        wrap(<FeedEditTop event={event} scope="all" guest={{ cover, rsvp: <p>The guest’s reply</p> }} cover={cover} rsvp={rsvp} onDone={onDone} />),
    );
}

const button = (name: string) => screen.getByRole('button', { name });
const blocks = () => [...document.querySelectorAll<HTMLElement>('[data-editor-section]')];
const blockOf = (id: string) => document.querySelector<HTMLElement>(`[data-editor-section="${id}"]`)!;
// The blocks from top to bottom, by what is saved.
const order = () => blocks().map((block) => block.dataset.editorSection);
const { sections: SAVED } = invitationDocumentSchema.parse(circusLayout().document);
const idOf = (type: InvitationSection['type']) => SAVED.find((section) => section.type === type)!.id;

// A tap on a text of a section, then the words in it.
async function typeOver(section: string, shown: string, words: string) {
    fireEvent.click(within(sectionOf(section)!).getByRole('button', { name: shown }));
    const box = await screen.findByRole('textbox', { name: 'Κείμενο' });
    emptyText(box);
    typeInto(box, words);
    fireEvent.keyDown(box, { key: 'Escape' });
}

async function save(): Promise<InvitationDocument> {
    await act(async () => void fireEvent.click(button('Αποθήκευση')));
    await waitFor(() => expect(sent.layouts).toHaveLength(1));
    return sent.layouts[0].document;
}
const guestSees = (document: InvitationDocument) => {
    cleanup();
    drawDesigned({ as: 'guest', layout: { ...circusLayout(), document } });
};
// An h2 being edited is a button to a screen reader, as on every other theme.
const heading = (section: string) => sectionOf(section)!.querySelector('h2')?.textContent;

const ALL = ['cover', 'invitation', 'countdown', 'parents', 'godparents', 'schedule', 'places', 'game', 'photos', 'wishes', 'gift', 'rsvp'];

describe('the page while it is edited', () => {
    it('is the design’s own, each section inside the tools of its block', async () => {
        edit();
        await waitFor(() => expect(drawnSections()).toEqual(ALL));
        expect(blocks()).toHaveLength(ALL.length);
        blocks().forEach((block, index) => expect(block.querySelector('[data-dz-section]')?.getAttribute('data-dz-section')).toBe(ALL[index]));
        // The app draws nothing of it a second time, and hangs no curtain before the host.
        expect(screen.queryByText("The app's own cover")).toBeNull();
        expect(document.querySelector('.dz_curtain')).toBeNull();
    });

    it('takes no taps on what would leave it or send something', async () => {
        edit();
        await screen.findByText(/Γιαγιά Μαρία/);
        const parts = [...document.querySelectorAll<HTMLElement>('.dz_part')].filter((part) => part.querySelector('a, button, form, p'));
        expect(parts.length).toBeGreaterThan(5);
        const works = parts.filter((part) => !part.closest('[inert]'));
        expect(works.flatMap((part) => [...part.querySelectorAll('a[href], form')])).toEqual([]);
        expect(screen.getByText('The reply').closest('[inert]')).not.toBeNull();
    });

    it('has the block’s name where there is no reply form', () => {
        edit(circusLayout(), null);
        expect(sectionOf('rsvp')).toBeNull();
        expect(within(blockOf(idOf('feedRsvp'))).getAllByText('RSVP').length).toBeGreaterThan(0);
    });

    it('keeps the app’s own drawing for a section with nothing in it yet, and for one the design has no look for', () => {
        const other = saved('dressCode');
        edit(circusLayout([saved('gallery', { images: [] }), other]));
        expect(sectionOf('photos')).toBeNull();
        expect(blockOf('gallery').querySelector('.smd-invitation')).not.toBeNull();
        expect(blockOf(other.id).querySelector('.smd-invitation')).not.toBeNull();
    });

    it('has the countdown and the places of an event without either, for the host alone', () => {
        const bare = circusEvent({
            schedule: { ...EVENT.schedule, startAt: null },
            sessions: [],
            location: { name: null, address: null, mapsUrl: null },
        });
        const layout = circusLayout([saved('countdown'), saved('locations')]);
        edit(layout, null, bare);
        expect(drawnSections()).toEqual(['cover', 'countdown', 'places']);
        cleanup();
        drawDesigned({ as: 'guest', event: bare, layout, rsvp: null });
        expect(drawnSections()).toEqual(['cover']);
    });

    it('is the app’s own when the file can’t be read, with the same tools', () => {
        edit(circusLayout(circusSections(), { format: 99 }));
        expect(drawnSections()).toEqual([]);
        expect(blocks()).toHaveLength(ALL.length);
        expect(screen.getByText("The app's own cover")).toBeTruthy();
    });
});

describe('typing in place', () => {
    it('saves a heading, which guests then read in every language', async () => {
        edit();
        await typeOver('parents', 'Ο θίασός μας', 'Η παρέα μας');
        await typeOver('rsvp', heading('rsvp')!, 'Πείτε μας!');
        const document = await save();
        guestSees(document);
        expect(heading('parents')).toBe('Η παρέα μας');
        expect(heading('rsvp')).toBe('Πείτε μας!');
        cleanup();
        drawDesigned({ as: 'guest', lang: 'en', layout: { ...circusLayout(), document } });
        expect(heading('parents')).toBe('Η παρέα μας');
    });

    it('takes an emptied heading off the guests’ page, and shows the host the design’s own words in grey', async () => {
        edit();
        await typeOver('parents', 'Ο θίασός μας', '');
        const hint = within(sectionOf('parents')!).getByText('Ο θίασός μας');
        expect(hint).toHaveClass('smd-text-hint');
        guestSees(await save());
        expect(heading('parents')).toBeUndefined();
        expect(screen.queryByText('Ο θίασός μας')).toBeNull();
    });

    it('goes back with undo', async () => {
        edit();
        await typeOver('parents', 'Ο θίασός μας', 'Η παρέα μας');
        expect(heading('parents')).toBe('Η παρέα μας');
        // Each letter is not a step of its own.
        fireEvent.click(button('Αναίρεση'));
        expect(heading('parents')).toBe('Ο θίασός μας');
    });

    it('changes the event’s name on the cover', () => {
        edit();
        const name = () => within(sectionOf('cover')!).getByRole('button', { name: 'Όνομα παιδιού' });
        expect(name().textContent).toBe(EVENT.title);
        fireEvent.click(name());
        const field = within(sectionOf('cover')!).getByRole('textbox');
        fireEvent.change(field, { target: { value: 'Η βάπτιση του Άρη' } });
        fireEvent.blur(field);
        expect(name().textContent).toBe('Η βάπτιση του Άρη');
        expect(button('Αποθήκευση')).toBeEnabled();
    });

    it('fills in an account the invitation keeps itself', async () => {
        edit(circusLayout([saved('gift', { accountHolder: 'Άννα', bank: '', iban: '' })]));
        // Empty lines say what goes in them.
        const hints = [...sectionOf('gift')!.querySelectorAll('.smd-text-hint')].map((hint) => hint.textContent);
        expect(hints).toHaveLength(2);
        await typeOver('gift', hints[0]!, 'Τράπεζα');
        const document = await save();
        expect(document.sections.find(({ type }) => type === 'gift')?.data).toMatchObject({ accountHolder: 'Άννα', bank: 'Τράπεζα' });
    });
});

describe('the block tools', () => {
    const pick = (id: string) => fireEvent.click(blockOf(id));

    it('hide a section, which leaves the guests’ page alone, and show it again', async () => {
        edit();
        const id = idOf('parentsPhoto');
        pick(id);
        fireEvent.click(within(blockOf(id)).getByRole('button', { name: 'Απόκρυψη ενότητας' }));
        expect(within(blockOf(id)).getByText('Κρυφή')).toBeTruthy();
        expect(sectionOf('parents')).not.toBeNull();
        const document = await save();
        guestSees(document);
        await waitFor(() => expect(drawnSections()).toEqual(ALL.filter((name) => name !== 'parents')));
        cleanup();
        edit({ ...circusLayout(), document });
        pick(id);
        fireEvent.click(within(blockOf(id)).getByRole('button', { name: 'Εμφάνιση ενότητας' }));
        expect(within(blockOf(id)).queryByText('Κρυφή')).toBeNull();
    });

    it('take the game off, and Add section has it', async () => {
        edit();
        const id = idOf('game');
        pick(id);
        fireEvent.click(within(blockOf(id)).getByRole('button', { name: 'Διαγραφή' }));
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Διαγραφή' }));
        await waitFor(() => expect(sectionOf('game')).toBeNull());
        fireEvent.click(button('Προσθήκη ενότητας'));
        fireEvent.click(await screen.findByRole('button', { name: 'Παιχνίδι' }));
        await waitFor(() => expect(sectionOf('game')).not.toBeNull());
        expect((await save()).sections.filter(({ type }) => type === 'game')).toHaveLength(1);
    });

    // The eye in the Add section list, with nothing else on the page.
    async function pictureOf(name: string) {
        edit(circusLayout([]));
        fireEvent.click(button('Προσθήκη ενότητας'));
        fireEvent.click(await screen.findByRole('button', { name: `Προεπισκόπηση: ${name}` }));
        return screen.findByRole('dialog', { name });
    }

    it.each([
        ['Παιχνίδι', 'game', 'Σκάστε τα μπαλόνια!'],
        ['Νονοί', 'godparents', 'Οι νονοί'],
        ['Αντίστροφη μέτρηση', 'countdown', 'Η παράσταση αρχίζει σε'],
    ])('show %s in Add section as the design draws it', async (name, section, words) => {
        const picture = await pictureOf(name);
        await waitFor(() => expect(picture.querySelector(`[data-dz-section="${section}"]`)).not.toBeNull());
        expect(within(picture).getByText(words)).toBeTruthy();
        // A picture: nothing in it can be tapped or typed in.
        expect(picture.querySelector('.dz_root')!.closest('[inert]')).not.toBeNull();
    });

    it('show the app’s own picture of a section the design has no look for', async () => {
        const picture = await pictureOf('Συχνές ερωτήσεις');
        expect(picture.querySelector('.dz_root')).toBeNull();
        expect(picture.querySelector('.smd-invitation')).not.toBeNull();
    });

    it('open the settings that aren’t the design’s: no look, no background', async () => {
        edit();
        pick(idOf('gallery'));
        fireEvent.click(button('Ρυθμίσεις ενότητας'));
        const sheet = await screen.findByRole('dialog');
        expect(within(sheet).queryByText('Χρώμα φόντου')).toBeNull();
        expect(blockOf(idOf('gallery')).querySelector('[role="slider"], [role="separator"]')).toBeNull();
    });
});

it('draws the sections in the order the host has saved', () => {
    const sections = circusSections();
    const moved: InvitationSection[] = [...sections.slice(1), sections[0]];
    edit(circusLayout(moved));
    expect(order().filter((id) => moved.some((section) => section.id === id))).toEqual(moved.map(({ id }) => id));
    expect(drawnSections().at(-2)).toBe('invitation');
});

it('shows it as guests see it, where nothing is sent', async () => {
    edit();
    await typeOver('parents', 'Ο θίασός μας', 'Η παρέα μας');
    fireEvent.click(button('Προεπισκόπηση'));
    expect(blocks()).toHaveLength(0);
    expect(drawnSections()).toEqual(ALL);
    expect(heading('parents')).toBe('Η παρέα μας');
    expect(screen.getByText('The guest’s reply')).toBeTruthy();
    expect(sectionOf('parents')!.closest('[inert]')).not.toBeNull();
    // Even a wish that gets past that stays here.
    const form = sectionOf('wishes')!.querySelector('form')!;
    fireEvent.change(form.querySelector('textarea')!, { target: { value: 'Να ζήσει!' } });
    await act(async () => void fireEvent.submit(form));
    expect(sent.wishes).toBe(0);
});
