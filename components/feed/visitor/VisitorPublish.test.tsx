import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { storyUser, storyWizardAppConfig } from '@/.storybook/fixtures';
import TryDesignPage from '@/app/(main)/try/PageClient';
import { settle } from '@/components/feed/edit/feedEditTopTestKit';
import { router } from '@/components/feed/visitor/navigationMock.testUtils';
import { fakeTrialServer, opened, press, visit } from '@/components/feed/visitor/visitorTestKit';
import { eventPlan, eventPlanOptions } from '@/lib/__fixtures__/eventPlans';
import { ERROR_CODES } from '@/lib/api/errors';
import type { AppConfigResponseDto, EventRequestDto } from '@/lib/api/types';
import { navigateToCheckout } from '@/lib/billing';
import { writeCreateEventWizardDraft } from '@/lib/createEventWizardDraft';
import { FEED_TOUR_SEEN_KEY } from '@/lib/feedEditTour';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { forgetTrialKey, saveTrialKey } from '@/lib/invitationTrial/keys';
import type { TrialDetails } from '@/lib/invitationTrial/types';
import { routes } from '@/lib/routes';
import en from '@/messages/en.json';

vi.mock('next/navigation', async () => (await import('@/components/feed/visitor/navigationMock.testUtils')).navigationMock);
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));
vi.mock('@/lib/billing', async (load) => ({ ...(await load<typeof import('@/lib/billing')>()), navigateToCheckout: vi.fn() }));

const DAY = 24 * 60 * 60 * 1000;
const startAt = new Date(Math.floor(Date.now() / DAY) * DAY + 60 * DAY).toISOString();
const DETAILS: TrialDetails = {
    ...EMPTY_TRIAL_DETAILS,
    title: 'Anna & Nikos',
    startAt,
    endAt: new Date(Date.parse(startAt) + DAY / 2).toISOString(),
    timezone: 'Europe/Athens',
    locationName: 'Church',
    locationAddress: 'Athens',
    rsvpDeadline: new Date(Date.parse(startAt) - 5 * DAY).toISOString(),
    reception: {
        title: null,
        startAt: new Date(Date.parse(startAt) + DAY / 8).toISOString(),
        locationName: 'Hall',
        locationAddress: 'Athens',
        mapsUrl: null,
    },
    setupMark: 'done',
};
const BASE = ['save_my_date', 'rsvp', 'schedule', 'wishlist'];
const plan = (code: string, extras: string[], durations: [number, number][]) =>
    eventPlan(code, [...BASE, ...extras], { initialOptions: eventPlanOptions(code, durations) });
const INV = plan(
    'INV',
    [],
    [
        [6, 5000],
        [12, 7500],
    ],
);
const INV_QR = plan(
    'INV_QR',
    ['gallery'],
    [
        [6, 7000],
        [12, 9900],
    ],
);
const INV_BOOK = plan('INV_BOOK', ['wishbook'], [[12, 10900]]);
const ALL_PLAN = plan('ALL', ['gallery', 'wishbook', 'posts'], [[12, 13900]]);
const appConfig = { ...(storyWizardAppConfig as unknown as AppConfigResponseDto), modules: [] };

const { publish } = en.InvitationEditor;
const wizard = en.CreateEventPage.wizard;
let server: ReturnType<typeof fakeTrialServer>;

const dialog = () => screen.getByRole('dialog');
const heading = () => within(dialog()).getByRole('heading', { level: 1 }).textContent;
const step = () => new URLSearchParams(window.location.search).get('step');
const go = async () => press(wizard.plan.continue);
const open = async (user: typeof storyUser | null = storyUser, address = '/try/t-1') => {
    server.state.user = user && user.userId;
    const page = await visit({ address, user, appConfig, children: <TryDesignPage /> });
    if (router.replace.mock.calls.length === 0) await opened();
    return page;
};
const publishIt = async () => {
    await press(publish);
    await waitFor(() => expect(step()).toBe('plan'));
    await screen.findByRole('button', { name: wizard.plan.continue }, { timeout: 5000 });
    await settle(150);
};
const payButton = () => screen.getByRole('button', { name: /pay/i });
const pay = async () => {
    for (const box of within(dialog()).getAllByRole('checkbox')) if (!(box as HTMLInputElement).checked) fireEvent.click(box);
    fireEvent.click(payButton());
    await settle(200);
};
const created = () => server.sent('POST', /^\/api\/events$/).map(({ body }) => body as EventRequestDto);
const patched = () => server.sent('PATCH', /^\/api\/events\//).map(({ body }) => body);
const checkouts = () => server.sent('POST', /\/checkout$/);

beforeEach(() => {
    server = fakeTrialServer();
    server.state.plans = [INV_QR, INV];
    server.state.appConfig = appConfig;
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.clearAllMocks();
});
afterEach(async () => {
    cleanup();
    // Leaving the page sends what is unsaved: without the server it would be tried again in the next test.
    await settle(50);
    vi.unstubAllGlobals();
    forgetTrialKey('t-1');
});

const seed = (details: Partial<TrialDetails> = {}, owner: string | null = storyUser.userId) =>
    server.seed({ details: { ...DETAILS, ...details }, document: { ...(server.seed().document as object), sections: [] } as never }, owner);

describe('publishing a design', () => {
    it('asks for the plan, then pays, with what the invitation has', async () => {
        seed();
        await open();
        await publishIt();
        expect(dialog()).toHaveTextContent('75€');
        await go();
        await waitFor(() => expect(step()).toBe('overview'));
        expect(created()).toEqual([]);
        await pay();
        expect(created()).toEqual([
            expect.objectContaining({
                planTierCode: 'INV',
                coverageOptionId: 'INV-12',
                visibility: 'PRIVATE',
                invitationTrial: { id: 't-1', revision: 1 },
            }),
        ]);
        // The nameless reception got its usual name first.
        expect(server.trials.get('t-1')!.details.reception!.title).toBe('Reception');
        expect(patched()).toEqual([]);
        expect(checkouts()).toHaveLength(1);
        expect(navigateToCheckout).toHaveBeenCalledWith('e-1', expect.anything(), undefined, '/events/e-1/feed?view=invitation');
        expect(window.localStorage.getItem('storywall.createEventWizard.t-1')).toBeNull();
    }, 30_000);

    it('ignores the answers of an ordinary run, a gift too', async () => {
        writeCreateEventWizardDraft({
            run: 'other',
            step: 'overview',
            eventType: 'BAPTISM',
            planCode: 'INV_QR',
            durationPicks: { INV: 'INV-6' },
            title: 'Other',
            startAt: '',
            timezone: '',
            locationName: '',
            locationAddress: '',
            mapsUrl: '',
            themePresetId: null,
            saveMyDateThemeSlug: null,
            gift: { isGift: true, details: { recipientLabel: 'Eva', giverDisplayName: 'Me', recipientEmail: '' } },
            checkoutCode: 'CODE',
        });
        seed();
        await open();
        await publishIt();
        await go();
        expect(dialog()).toHaveTextContent('Anna & Nikos');
        await pay();
        expect(created()[0]).toMatchObject({ title: 'Anna & Nikos', eventType: 'WEDDING', planTierCode: 'INV', coverageOptionId: 'INV-12' });
        expect(server.calls.some(({ path }) => path.includes('gift'))).toBe(false);
        expect(checkouts()[0].body).not.toHaveProperty('collaborationCode');
    }, 30_000);

    it('asks only for what is missing, and saves it to the invitation before moving on', async () => {
        seed({ locationAddress: null });
        await open();
        await publishIt();
        await go();
        await waitFor(() => expect(step()).toBe('details'));
        fireEvent.change(document.querySelector('input[name="locationAddress"], #locationAddress') ?? screen.getByLabelText(/address/i), {
            target: { value: 'Patra' },
        });
        server.refuse('PUT /api/invitation-trials/t-1', { status: 400 });
        await go();
        await waitFor(() => expect(step()).toBe('details'));
        expect(within(dialog()).getByRole('alert')).toBeInTheDocument();
        await go();
        await waitFor(() => expect(step()).toBe('overview'));
        expect(server.trials.get('t-1')!.details).toMatchObject({ locationAddress: 'Patra', title: 'Anna & Nikos' });
        expect(created()).toEqual([]);
    }, 30_000);

    it('says so when no plan fits, and never shows another type', async () => {
        server.state.plans = [eventPlan('FEED', ['posts', 'schedule'])];
        seed();
        await open();
        await publishIt();
        expect(dialog()).toHaveTextContent(en.InvitationEditor.noInvitationPlans);
        expect(screen.getByRole('button', { name: wizard.plan.continue })).toBeDisabled();
    }, 30_000);

    it('closes back to the editor from the plan step', async () => {
        seed();
        await open();
        await publishIt();
        await press(wizard.close);
        await waitFor(() => expect(screen.queryByRole('heading', { name: wizard.plan.headingLite })).toBeNull());
        expect(window.location.search).toBe('');
        expect(screen.getByRole('button', { name: publish })).toBeInTheDocument();
        expect(router.replace).not.toHaveBeenCalled();
    }, 30_000);
});

describe('the end of the guide', () => {
    const { adminNote, saveToAccount } = en.InvitationTrial;
    const { see, guide } = en.InvitationSetup;
    const finishGuide = async (user: typeof storyUser | null = null) => {
        seed({ setupMark: null }, user && user.userId);
        if (!user) saveTrialKey('t-1', { token: 'key-t-1', themeSlug: 'olive', expiresAt: '2099-01-01T00:00:00Z' });
        await open(user);
        for (let step = 0; step < 4; step++) await press(en.InvitationEditor.tour.skip);
        await press('Continue');
        await screen.findByRole('button', { name: see });
    };

    it('publishes from there, and closing the plans shows the editor without its tour', async () => {
        await finishGuide();
        expect(screen.getByRole('button', { name: publish })).toHaveFocus();
        window.localStorage.removeItem(FEED_TOUR_SEEN_KEY);
        await publishIt();
        expect(screen.queryByRole('dialog', { name: guide })).toBeNull();
        await settle(1500);
        expect(screen.getAllByRole('dialog')).toHaveLength(1);
        await press(wizard.close);
        await waitFor(() => expect(window.location.search).toBe(''));
        expect(await screen.findByRole('button', { name: publish })).toBeInTheDocument();
    }, 30_000);

    it('keeps it on an account without paying', async () => {
        await finishGuide();
        await press(saveToAccount);
        expect(router.push.mock.calls).toEqual([[routes.auth.login({ next: '/try/t-1' })]]);
    }, 30_000);

    it('has no Publish for an admin, and no account to offer to one who has it', async () => {
        await finishGuide({ ...storyUser, role: 'ADMIN' });
        expect(screen.queryByRole('button', { name: publish })).toBeNull();
        expect(screen.getByText(adminNote)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: saveToAccount })).toBeNull();
    }, 30_000);
});

describe('the extras and the plan', () => {
    const gallery = feedModuleSection('gallery', () => 'g');

    const qr = () => within(dialog()).getByRole('checkbox', { name: `${en.PlanNames.products.QR}, +24€` });

    it('opens with the extras of the design ticked, and pays for what is left ticked', async () => {
        const trial = seed();
        trial.document = { ...(trial.document as object), sections: [gallery] } as never;
        await open();
        await publishIt();
        expect(within(dialog()).getByRole('group', { name: en.PricedExtras.heading })).toBeInTheDocument();
        expect(qr()).toBeChecked();
        expect(within(dialog()).getByRole('status')).toHaveTextContent('99€');
        expect(within(dialog()).queryByRole('button', { name: wizard.plan.compare })).toBeNull();
        fireEvent.click(qr());
        expect(qr()).not.toBeChecked();
        expect(within(dialog()).getByRole('status')).toBeEmptyDOMElement();
        await go();
        expect(payButton()).toHaveTextContent('75');
        await pay();
        expect(created()[0]).toMatchObject({ planTierCode: 'INV', coverageOptionId: 'INV-12' });
    }, 30_000);

    it('keeps what is ticked here on the design, so another Publish has it too', async () => {
        seed();
        const extras = () => server.trials.get('t-1')!.details.extras;
        await open();
        await publishIt();
        fireEvent.click(qr());
        expect(qr()).toBeChecked();
        await waitFor(() => expect(extras()).toEqual(['qr']), { timeout: 5000 });
        await press(wizard.close);
        await publishIt();
        expect(qr()).toBeChecked();
        fireEvent.click(qr());
        await waitFor(() => expect(extras()).toEqual([]), { timeout: 5000 });
    }, 30_000);

    it('puts the guest book on the invitation when it is picked here, and takes it out when it is not', async () => {
        seed();
        server.state.plans = [INV, INV_BOOK, ALL_PLAN];
        const book = () => within(dialog()).getByRole('checkbox', { name: new RegExp(en.PlanNames.products.WISHBOOK) });
        const books = () =>
            (server.trials.get('t-1')!.document as { sections: { data: { module?: string } }[] }).sections.filter(
                ({ data }) => data.module === 'wishbook',
            );
        await open();
        await publishIt();
        fireEvent.click(book());
        await waitFor(() => expect(books()).toHaveLength(1), { timeout: 5000 });
        await press(wizard.close);
        await publishIt();
        expect(book()).toBeChecked();
        fireEvent.click(book());
        await waitFor(() => expect(books()).toHaveLength(0), { timeout: 5000 });
        await press(wizard.close);
        await publishIt();
        expect(book()).not.toBeChecked();
        // Also under Social Feed, which brings it.
        fireEvent.click(book());
        fireEvent.click(within(dialog()).getByRole('checkbox', { name: new RegExp(en.PlanNames.products.FEED) }));
        await go();
        await pay();
        expect(created()[0]).toMatchObject({ planTierCode: ALL_PLAN.code });
        expect(books()).toHaveLength(1);
    }, 30_000);

    it('keeps an untick after a reload, and forgets it once the design has other extras', async () => {
        seed({ extras: ['qr'] });
        await open();
        await publishIt();
        expect(qr()).toBeChecked();
        fireEvent.click(qr());
        await waitFor(() => expect(server.trials.get('t-1')!.details.extras).toEqual([]));
        cleanup();
        const address = `${window.location.pathname}${window.location.search}`;
        await open(storyUser, address);
        await screen.findByRole('group', { name: en.PricedExtras.heading }, { timeout: 5000 });
        expect(qr()).not.toBeChecked();
        cleanup();
        seed({ extras: [] });
        await open(storyUser, address);
        await screen.findByRole('group', { name: en.PricedExtras.heading }, { timeout: 5000 });
        cleanup();
        seed({ extras: ['qr'] });
        await open(storyUser, address);
        await screen.findByRole('group', { name: en.PricedExtras.heading }, { timeout: 5000 });
        expect(qr()).toBeChecked();
    }, 30_000);
});

describe('no wrong charge', () => {
    const toReview = async () => {
        seed();
        await open();
        await publishIt();
        await go();
    };

    it.each([
        ['the last save', 'PUT /api/invitation-trials/t-1', { status: 400 }],
        ['making the event', 'POST /api/events', { status: 500, errorCode: ERROR_CODES.INTERNAL_ERROR }],
        ['reading the event', 'GET /api/events/e-1/billing', { status: 400 }],
    ])(
        'never opens checkout when %s fails, and does on another try',
        async (_, request, answer) => {
            await toReview();
            server.refuse(request, answer);
            await pay();
            expect(checkouts()).toEqual([]);
            expect(within(dialog()).getAllByRole('alert').length).toBeGreaterThan(0);
            if (request.startsWith('POST')) expect(dialog()).toHaveTextContent(en.InvitationTrial.publishFailed);
            await pay();
            expect(checkouts()).toHaveLength(1);
            expect(server.events.size).toBe(1);
        },
        30_000,
    );

    it('keeps the event when its answer is lost or checkout is refused, with the plan locked and the duration open', async () => {
        await toReview();
        server.refuse('POST /api/events/e-1/checkout', { status: 409 });
        await pay();
        expect(navigateToCheckout).not.toHaveBeenCalled();
        fireEvent.click(within(dialog()).getByRole('button', { name: en.CreateEventPage.selection.change }));
        await settle(150);
        expect(heading()).toBeTruthy();
        const durations = within(dialog()).getAllByRole('radio');
        expect(durations.map(({ textContent }) => textContent)).toHaveLength(2);
        fireEvent.click(durations[0]);
        await go();
        expect(payButton()).toHaveTextContent('50');
        server.refuse('PATCH /api/events/e-1', { status: 409 });
        await pay();
        expect(checkouts()).toHaveLength(1);
        await pay();
        expect(patched().at(-1)).toEqual({ coverageOptionId: 'INV-6' });
        expect(server.events.get('e-1')!.coverageOptionId).toBe('INV-6');
        expect(created()).toHaveLength(1);
        expect(checkouts()).toHaveLength(2);
        expect(navigateToCheckout).toHaveBeenCalledTimes(1);
    }, 30_000);

    it('goes on after a reload with the same event, its plan and what was picked', async () => {
        await toReview();
        server.refuse('POST /api/events/e-1/checkout', { status: 409 });
        await pay();
        cleanup();
        const address = `${window.location.pathname}${window.location.search}`;
        await open(storyUser, address);
        await waitFor(() => expect(payButton()).toHaveTextContent('75'), { timeout: 5000 });
        expect(router.replace).not.toHaveBeenCalled();
        // Changed on the event in the meantime.
        server.events.get('e-1')!.event.title = 'Elsewhere';
        await pay();
        expect(patched()).toEqual([{ title: 'Anna & Nikos' }]);
        expect(created()).toHaveLength(1);
        expect(navigateToCheckout).toHaveBeenCalledTimes(1);
    }, 30_000);

    // Chosen while this tab has nothing left to save, and while its last save is still to go.
    it.each([
        ['at Pay', { title: 'Party', startAt: null, locationName: 'Hall', locationAddress: 'Athens', mapsUrl: null }],
        ['at the last save', DETAILS.reception],
    ])(
        "shows the event's real plan and price when another tab chose another, found %s",
        async (_, reception) => {
            seed({ reception });
            await open();
            await publishIt();
            await go();
            server.state.user = storyUser.userId;
            await fetch('http://test/api/events', {
                method: 'POST',
                body: JSON.stringify({ planTierCode: 'INV_QR', coverageOptionId: 'INV_QR-6', invitationTrial: { id: 't-1', revision: 0 } }),
            });
            await pay();
            await waitFor(() => expect(payButton()).toHaveTextContent('70'), { timeout: 5000 });
            expect(checkouts()).toEqual([]);
            expect(dialog()).toHaveTextContent(en.ApiErrors.invitationTrialPlanChosen);
            await pay();
            expect(server.events.get('e-1')!.planTierCode).toBe('INV_QR');
            expect(checkouts()).toHaveLength(1);
        },
        30_000,
    );

    it('takes the same event when it exists already, on the duration of the review', async () => {
        seed({ reception: null });
        await open();
        await publishIt();
        await go();
        // Pay went through before, and its answer was lost.
        await fetch('http://test/api/events', {
            method: 'POST',
            body: JSON.stringify({ planTierCode: 'INV', coverageOptionId: 'INV-6', invitationTrial: { id: 't-1', revision: 0 } }),
        });
        for (const box of within(dialog()).getAllByRole('checkbox')) fireEvent.click(box);
        fireEvent.click(payButton());
        fireEvent.click(payButton());
        await settle(200);
        expect(server.events.size).toBe(1);
        expect(created()).toHaveLength(2);
        expect(patched()).toEqual([{ coverageOptionId: 'INV-12' }]);
        expect(checkouts()).toHaveLength(1);
    }, 30_000);

    it('opens the details when the server refuses one at Pay', async () => {
        await toReview();
        server.refuse('POST /api/events', { status: 400, errorCode: 3001, errors: { locationAddress: 'must not be blank' } });
        await pay();
        await waitFor(() => expect(step()).toBe('details'));
        expect(checkouts()).toEqual([]);
        expect(server.events.size).toBe(0);
    }, 30_000);

    it('shows the invitation as it is now when another tab changed it, and charges nothing', async () => {
        const trial = seed({ reception: null });
        await open();
        await publishIt();
        await go();
        trial.details = { ...trial.details, title: 'Eleni & Petros' };
        trial.revision += 1;
        await pay();
        await waitFor(() => expect(dialog()).toHaveTextContent('Eleni & Petros'), { timeout: 5000 });
        expect(checkouts()).toEqual([]);
        expect(server.events.size).toBe(0);
    }, 30_000);

    it('charges nothing when the last save meets newer changes from another tab', async () => {
        await toReview();
        server.trials.get('t-1')!.revision += 1;
        await pay();
        expect(dialog()).toHaveTextContent(en.InvitationEditor.conflictTitle);
        expect(created()).toEqual([]);
        expect(checkouts()).toEqual([]);
        // Back in the editor, the newer copy can be opened.
        await act(async () => window.history.go(-2));
        await waitFor(() => expect(screen.getByRole('button', { name: en.InvitationEditor.conflictReload })).toBeInTheDocument());
    }, 30_000);

    it('moves the event and its reception to a date typed after the event exists', async () => {
        await toReview();
        server.refuse('POST /api/events/e-1/checkout', { status: 409 });
        await pay();
        fireEvent.click(within(dialog()).getByRole('button', { name: wizard.review.edit }));
        await settle(150);
        const date = document.querySelector<HTMLInputElement>('input[type="date"]')!;
        const next = new Date(Date.parse(startAt) - 10 * DAY).toISOString().slice(0, 10);
        fireEvent.change(date, { target: { value: next } });
        await go();
        server.refuse('PATCH /api/event-sessions/s-2', { status: 500 });
        await pay();
        expect(checkouts()).toHaveLength(1);
        await pay();
        const { event } = server.events.get('e-1')!;
        expect(event.schedule.startAt!.slice(0, 10)).toBe(next);
        expect(Date.parse(event.schedule.rsvpDeadline!)).toBeLessThan(Date.parse(event.schedule.startAt!));
        expect(event.sessions![0].startAt!.slice(0, 10)).toBe(next);
        expect(checkouts()).toHaveLength(2);
    }, 30_000);

    it('leaves for the event when the wizard is closed after Pay made it', async () => {
        await toReview();
        server.refuse('POST /api/events/e-1/checkout', { status: 409 });
        await pay();
        act(() => window.history.go(-2));
        await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/events/e-1/feed?view=invitation'));
    }, 30_000);

    it('opens the event, not checkout, when it was paid elsewhere', async () => {
        await toReview();
        server.refuse('POST /api/events/e-1/checkout', { status: 409 });
        await pay();
        server.events.get('e-1')!.eventStatus = 'ACTIVE';
        await pay();
        expect(checkouts()).toHaveLength(1);
        expect(router.replace).toHaveBeenCalledWith('/events/e-1/feed?view=invitation');
    }, 30_000);
});

describe('signing in on the way', () => {
    it('waits for the invitation to be on the account, and tries again', async () => {
        seed({}, null);
        saveTrialKey('t-1', { token: 'key-t-1', themeSlug: 'olive', expiresAt: '2099-01-01T00:00:00Z' });
        const page = await open(null);
        await publishIt();
        await go();
        await waitFor(() => expect(step()).toBe('account'));
        expect(created()).toEqual([]);
        server.refuse('POST /api/invitation-trials/t-1/claim', { status: 500 });
        server.state.user = storyUser.userId;
        await page.signIn();
        await settle(200);
        await waitFor(() => expect(step()).toBe('account'));
        await press(en.InvitationEditor.retry);
        await waitFor(() => expect(step()).toBe('overview'));
        expect(server.trials.get('t-1')!.owned).toBe(true);
        await pay();
        expect(checkouts()).toHaveLength(1);
    }, 30_000);
});
