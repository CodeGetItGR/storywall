import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { circusEvent, circusGift, circusHandlers, circusLayout, circusWishes, saved, savedModule } from '@/components/designs/feed/designedFeedData';
import { designServer, drawDesigned, sectionOf, stubBrowser } from '@/components/designs/feed/testDesignedFeed';
import { MemberInvitationRsvp } from '@/components/feed/rsvp/MemberInvitationRsvp';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import type { InvitationSection } from '@/lib/invitation/sections';
import el from '@/messages/el.json';

// What a guest does in an invitation with a design made of files: a wish, the gift account, the reply and the curtain.

vi.hoisted(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'http://api.test';
});
vi.mock('@/components/designs/playpenFont', () => ({ playpenSans: { variable: 'playpen' } }));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: 'fonts' }));
vi.mock('next/navigation', () => ({
    usePathname: () => '/events/evt-circus/feed',
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => ({ push() {}, replace() {}, refresh() {}, prefetch() {} }),
}));
vi.mock('@sentry/nextjs', async () => ({ ErrorBoundary: (await import('@sentry/react')).ErrorBoundary, captureException: vi.fn() }));

vi.setConfig({ testTimeout: 30_000 });
beforeAll(() => designServer.listen({ onUnhandledRequest: 'bypass' }));
afterAll(() => designServer.close());
beforeEach(() => {
    stubBrowser();
    Element.prototype.scrollIntoView = () => {};
});
afterEach(() => {
    cleanup();
    designServer.resetHandlers();
    vi.unstubAllGlobals();
    localStorage.clear();
    delete (Element.prototype as Partial<Element>).scrollIntoView;
});

const only = (section: InvitationSection) => circusLayout([section]);
const inside = (name: string) => within(sectionOf(name)!);
const words = el.WishbookPage;

describe('wishes', () => {
    const layout = only(savedModule('wishbook'));

    it("shows a guest their own, and sends one with their name on it to the event's wishbook", async () => {
        const sent: unknown[] = [];
        designServer.use(
            http.post('*/api/events/:eventId/wishbook', async ({ request, params }) => {
                sent.push([params.eventId, await request.json()]);
                return HttpResponse.json({ ...circusWishes[0], id: 'new', guestName: 'Maria Papadopoulou', message: 'Να ζήσει!' }, { status: 201 });
            }),
        );
        drawDesigned({ layout });
        await screen.findByText(circusWishes[0].message!, { exact: false });
        expect(screen.queryByText(circusWishes[1].message!, { exact: false })).toBeNull();
        // The rest of their own are on the wishbook's page.
        expect(inside('wishes').getByRole('link').getAttribute('href')).toMatch(/evt-circus.*wishbook.*#my-wishes-title$/);

        await userEvent.type(inside('wishes').getByLabelText(words.messageAriaLabel), 'Να ζήσει!');
        await userEvent.click(inside('wishes').getByRole('button', { name: words.addToWishbook }));
        await inside('wishes').findByText(words.wishSentTitle);
        expect(sent).toEqual([['evt-circus', { message: 'Να ζήσει!', guestName: 'Maria Papadopoulou' }]]);
        expect(inside('wishes').getAllByText('Να ζήσει!', { exact: false })).toHaveLength(1);
    });

    it('keeps the wish in its box when the server refuses it', async () => {
        designServer.use(http.post('*/api/events/:eventId/wishbook', () => new HttpResponse(null, { status: 500 })));
        drawDesigned({ layout });
        const field = inside('wishes').getByLabelText(words.messageAriaLabel);
        await userEvent.type(field, 'Να ζήσει!');
        await userEvent.click(inside('wishes').getByRole('button', { name: words.addToWishbook }));
        await inside('wishes').findByRole('alert');
        expect(field).toHaveValue('Να ζήσει!');
    });

    it('shows a host every one of them and no form', async () => {
        drawDesigned({ as: 'host', layout });
        for (const { message } of circusWishes) await screen.findByText(message!, { exact: false });
        expect(inside('wishes').queryByRole('textbox')).toBeNull();
        expect(inside('wishes').getByRole('link')).toHaveTextContent(`(${circusWishes.length})`);
    });

    it('leaves a recorded wish to its own page', async () => {
        const recorded = { ...circusWishes[0], id: 'voice', message: null, guestName: 'Φωνή' } as never;
        designServer.use(...circusHandlers({ wishes: [recorded, circusWishes[1]] }));
        drawDesigned({ as: 'host', layout });
        await screen.findByText(circusWishes[1].message!, { exact: false });
        expect(screen.queryByText('Φωνή', { exact: false })).toBeNull();
        expect(inside('wishes').getByRole('link')).toHaveTextContent('(2)');
    });
});

describe('the gift', () => {
    it("is the event's account, with the hosts' note", async () => {
        designServer.use(...circusHandlers({ gift: { ...circusGift, note: 'Για το ταξίδι του' } }));
        drawDesigned({ layout: only(savedModule('wishlist')) });
        await screen.findByText('Για το ταξίδι του');
        const text = sectionOf('gift')!.textContent!.replace(/\s/g, '');
        expect(text).toContain(circusGift.iban.replace(/\s/g, ''));
        expect(text).toContain(circusGift.accountHolder!.replace(/\s/g, ''));
    });

    it('is the one written in the invitation on an event without that tool', () => {
        drawDesigned({ layout: only(saved('gift', { accountHolder: 'Άννα', bank: 'Τράπεζα', iban: 'GR1601101250000000012300695' })) });
        expect(inside('gift').getByText('Άννα')).toBeInTheDocument();
    });
});

describe('the reply', () => {
    const event = circusEvent({ sessions: [], schedule: { ...circusEvent().schedule, rsvpDeadline: null } });
    const rsvp = <MemberInvitationRsvp event={event} memberId="mem-guest" rsvpId={null} closed={false} />;

    it("stands in the design's section under the design's heading alone, and is sent as from any invitation", async () => {
        const sent: object[] = [];
        designServer.use(
            http.post('*/api/rsvps', async ({ request }) => {
                sent.push((await request.json()) as object);
                return HttpResponse.json({ id: 'rsvp-1', attendanceStatus: 'ATTENDING', adultCount: 1, childCount: 0, notes: null }, { status: 201 });
            }),
        );
        drawDesigned({ event, layout: circusLayout([]), rsvp });
        expect(inside('rsvp').getAllByRole('heading')).toHaveLength(1);
        expect(sectionOf('rsvp')!.querySelector('.feed-rsvp-title')).toBeNull();
        expect(sectionOf('rsvp')!.querySelector('[data-part="form"]')).not.toBeNull();

        await userEvent.click(inside('rsvp').getAllByRole('radio')[0]);
        await userEvent.click(sectionOf('rsvp')!.querySelector('button[type="submit"]')!);
        await waitFor(() => expect(sent).toHaveLength(1));
        expect(sent[0]).toMatchObject({ attendanceStatus: 'ATTENDING', eventMemberId: 'mem-guest', adultCount: 1 });
        // The thanks take the form's place, in the same section.
        await inside('rsvp').findByRole('img', { name: INVITATION_LABELS.el.rsvpThanks });
    });
});

describe('the curtain', () => {
    // Its pictures are here at once.
    beforeEach(() => {
        stubBrowser({ still: false });
        vi.stubGlobal(
            'Image',
            class {
                onload = () => {};
                decode = () => Promise.resolve();
                set src(_: string) {
                    queueMicrotask(() => this.onload());
                }
            },
        );
        window.scrollTo = () => {};
    });
    const event = () => circusEvent({ id: `evt-${Math.random()}` });

    it('hangs before a guest, in the words of the design, until they tap it', async () => {
        const own = event();
        drawDesigned({ event: own, layout: circusLayout([]) });
        const curtain = screen.getByRole('dialog', { name: own.title });
        const skip = await within(curtain).findByRole('button', { name: el.InvitationDesign.skip });
        expect(curtain).toHaveTextContent(el.InvitationDesign.openHint);
        fireEvent.click(skip);
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        cleanup();
        drawDesigned({ event: own, layout: circusLayout([]) });
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it("doesn't hang before a host", () => {
        drawDesigned({ as: 'host', event: event(), layout: circusLayout([]) });
        expect(screen.queryByRole('dialog')).toBeNull();
    });
});
