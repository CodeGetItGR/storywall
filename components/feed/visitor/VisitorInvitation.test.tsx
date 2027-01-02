import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { storyUser } from '@/.storybook/fixtures';
import TryDesignPage from '@/app/(main)/try/PageClient';
import { barButtons, blocks, editRow, rowButtons, settle, tap, tapBar } from '@/components/feed/edit/feedEditTopTestKit';
import { router } from '@/components/feed/visitor/navigationMock.testUtils';
import { fakeTrialServer, opened, press, PRICED_PLANS, visit } from '@/components/feed/visitor/visitorTestKit';
import { COMBINATION_PLANS, eventPlan } from '@/lib/__fixtures__/eventPlans';
import { ERROR_CODES } from '@/lib/api/errors';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import type { InvitationDocument } from '@/lib/invitation/document';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { forgetTrialKey, saveTrialKey, trialKey } from '@/lib/invitationTrial/keys';
import type { TrialExtra } from '@/lib/invitationTrial/types';
import { routes } from '@/lib/routes';
import en from '@/messages/en.json';

vi.mock('next/navigation', async () => (await import('@/components/feed/visitor/navigationMock.testUtils')).navigationMock);
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));
// jsdom draws no canvas: the photo goes as picked.
vi.mock('browser-image-compression', () => ({ default: async (file: File) => file }));
// What Publish opens has its own tests (VisitorPublish.test.tsx). Here it is the button that saves at once.
vi.mock('@/components/event/create/wizard/CreateEventDialog', () => ({ default: () => null }));

const NEW = '/try?design=olive&lang=en';
const { adminNote, gone, keptNote, notRemembered, saveToAccount, savedNote } = en.InvitationTrial;
const { publish, sections, undo, conflictTitle, conflictReload } = en.InvitationEditor;
const DONE = { ...EMPTY_TRIAL_DETAILS, title: 'Anna & Nikos', setupMark: 'done' as const };

let server: ReturnType<typeof fakeTrialServer>;
const open = async (address: string, user: typeof storyUser | null = null) => {
    server.state.user = user && user.userId;
    const page = await visit({ address, user, children: <TryDesignPage /> });
    if (router.replace.mock.calls.length === 0) await opened();
    return page;
};
const keep = (id = 't-1', key = `key-${id}`) => saveTrialKey(id, { token: key, themeSlug: 'olive', expiresAt: '2099-01-01T00:00:00Z' });
const guide = () => screen.queryByRole('dialog', { name: en.InvitationSetup.guide });
const writes = () => server.calls.filter(({ method }) => method !== 'GET').map(({ method, path }) => `${method} ${path}`);
const nameCouple = async () => {
    const [first, second] = screen.getAllByRole('textbox');
    fireEvent.change(first, { target: { value: 'Anna' } });
    fireEvent.change(second, { target: { value: 'Nikos' } });
    await press('Continue');
};

beforeEach(() => {
    server = fakeTrialServer();
    vi.clearAllMocks();
});
afterEach(async () => {
    cleanup();
    // Leaving the page sends what is unsaved: without the server it would be tried again in the next test.
    await settle(50);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    window.localStorage.clear();
    ['t-1', 't-2'].forEach(forgetTrialKey);
});

describe('the guide again', () => {
    const reception = { title: 'Reception', startAt: '2099-07-04T18:00:00Z', locationName: 'The Estate', locationAddress: null, mapsUrl: null };
    const PLACES = {
        ...DONE,
        startAt: '2099-07-04T15:00:00Z',
        endAt: '2099-07-05T01:00:00Z',
        timezone: 'Europe/Athens',
        locationName: 'Saint Nicholas',
        reception,
    };

    it('opens from the editor with what is saved, and closes back to it', async () => {
        server.seed({ details: DONE });
        keep();
        await open('/try/t-1');
        expect(guide()).toBeNull();
        await press(en.InvitationSetup.guide);
        expect(await screen.findByRole('dialog', { name: en.InvitationSetup.guide }, { timeout: 5000 })).toBeInTheDocument();
        expect(screen.getByDisplayValue('Anna')).toBeInTheDocument();
        await nameCouple();
        expect(document.querySelector('input[type="date"]')).toBeInTheDocument();
    }, 30_000);

    it("opens on the place from the reception's map button, and the ceremony's opens its own sheet", async () => {
        server.seed({ details: PLACES });
        keep();
        await open('/try/t-1');
        const places = blocks().find((block) => block.getAttribute('aria-label') === 'Places')!;
        const [ceremony, second] = places.querySelectorAll('.link-button-tool');
        await tap(ceremony);
        await press(en.InvitationEditor.eventLock.change);
        expect(guide()).toBeNull();
        expect(screen.getByDisplayValue('Saint Nicholas')).toBeInTheDocument();
        fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
        await settle(100);
        await tap(second);
        await press(en.InvitationEditor.eventLock.change);
        expect(await screen.findByRole('dialog', { name: en.InvitationSetup.guide }, { timeout: 5000 })).toBeInTheDocument();
        expect(screen.getByDisplayValue('The Estate')).toBeInTheDocument();
    }, 30_000);

    it('is not offered for an event type without one', async () => {
        server = fakeTrialServer({ eventType: 'PARTY' });
        server.seed({ details: { ...EMPTY_TRIAL_DETAILS, title: 'Party' } });
        keep();
        await open('/try/t-1');
        expect(blocks().length).toBeGreaterThan(0);
        expect(screen.queryByRole('button', { name: en.InvitationSetup.guide })).toBeNull();
    }, 30_000);
});

describe('starting from a design', () => {
    it('opens the guide and stores nothing, then takes its own address with the first step on screen', async () => {
        await open(NEW);
        expect(guide()).toBeInTheDocument();
        expect(writes()).toEqual([]);
        const screenBefore = guide();
        await nameCouple();
        expect(writes()).toEqual(['POST /api/invitation-trials']);
        expect(server.trials.get('t-1')).toMatchObject({ themeSlug: 'olive', details: { title: 'Anna & Nikos' } });
        expect(window.location.pathname + window.location.search).toBe('/try/t-1');
        // The guide is on its next step: neither the guide nor what it holds started over.
        expect(guide()).toBe(screenBefore);
        expect(document.querySelector('input[type="date"]')).toBeInTheDocument();
        expect(server.sent('GET', /invitation-trials/)).toEqual([]);
    }, 30_000);

    it('goes on with the unfinished one of the same design', async () => {
        server.seed({ details: DONE });
        keep();
        await open(NEW);
        expect(blocks().length).toBeGreaterThan(0);
        expect(window.location.pathname).toBe('/try/t-1');
        expect(writes()).toEqual([]);
    }, 30_000);

    it("goes on with the account's own when signed in", async () => {
        server.seed({ id: 't-2', details: DONE }, storyUser.userId);
        await open(NEW, storyUser);
        expect(window.location.pathname).toBe('/try/t-2');
    }, 30_000);

    it('says when the design is not there, with a way home', async () => {
        server.state.themeIsHidden = true;
        await open(NEW);
        expect(screen.getByRole('heading')).toHaveTextContent(en.ApiErrors.themePresetNotSelectable);
        expect(screen.getByRole('link')).toHaveAttribute('href', '/');
        cleanup();
        await open('/try');
        expect(screen.getByRole('heading')).toHaveTextContent(en.ApiErrors.themePresetNotSelectable);
    });

    it('starts nothing while no invitation is on sale for its event type', async () => {
        server.state.plans = [];
        await open(NEW);
        expect(screen.getByRole('heading')).toHaveTextContent(en.ApiErrors.themePresetNotSelectable);
        expect(writes()).toEqual([]);
    });

    it('still opens one that was started before the sale stopped, whole', async () => {
        server.state.plans = [];
        server.seed({ details: DONE });
        keep();
        await open('/try/t-1');
        const whole = blocks().length;
        cleanup();
        server.state.plans = [eventPlan('INV', ['save_my_date', 'rsvp', 'schedule', 'wishlist'])];
        await open('/try/t-1');
        expect(whole).toBeGreaterThan(0);
        expect(whole).toBe(blocks().length);
    });

    it('tries again when the server does not answer', async () => {
        server.refuse('GET /api/plan-tiers', { status: 503 });
        await open(NEW);
        await press(en.InvitationEditor.retry);
        expect(guide()).toBeInTheDocument();
    }, 30_000);

    it('opens the editor at once for a type without a guide', async () => {
        server = fakeTrialServer({ eventType: 'CORPORATE' });
        await open(NEW);
        expect(guide()).toBeNull();
        expect(barButtons().length).toBeGreaterThan(0);
    }, 30_000);
});

describe('opening it again', () => {
    it('opens the guide until it is closed or finished', async () => {
        server.seed({ details: { ...DONE, setupMark: null } });
        keep();
        await open('/try/t-1');
        expect(guide()).toBeInTheDocument();
        cleanup();
        server.trials.get('t-1')!.details.setupMark = 'closed';
        await open('/try/t-1');
        expect(guide()).toBeNull();
        expect(blocks().length).toBeGreaterThan(0);
        expect(screen.getByText(keptNote)).toBeInTheDocument();
    }, 30_000);

    it('looks the same expired, lost and of someone else', async () => {
        const screens: string[] = [];
        // Never there or expired; without its key; with another one's.
        for (const prepare of [() => {}, () => server.seed(), () => keep('t-1', 'other')]) {
            prepare();
            await open('/try/t-1');
            screens.push(document.body.innerHTML);
            cleanup();
        }
        expect(new Set(screens).size).toBe(1);
        await open('/try/t-1');
        expect(screen.getByRole('heading', { name: gone.title })).toBeInTheDocument();
        expect(screen.getByText(gone.signedOut)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: en.InvitationEditor.signIn })).toHaveAttribute('href', '/login?next=%2Ftry%2Ft-1');
        expect(screen.getByRole('link', { name: gone.startAgain })).toBeInTheDocument();
    });

    it("opens the account's own after signing in", async () => {
        server.seed({ details: DONE }, storyUser.userId);
        const page = await open('/try/t-1');
        expect(screen.getByText(gone.signedOut)).toBeInTheDocument();
        server.state.user = storyUser.userId;
        await page.signIn();
        await opened();
        expect(blocks().length).toBeGreaterThan(0);
    }, 30_000);

    it("says how long an account's are kept when it is signed in", async () => {
        await open('/try/t-9', storyUser);
        expect(screen.getByText(gone.signedIn)).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: en.InvitationEditor.signIn })).toBeNull();
    });

    it('goes to the event it became', async () => {
        server.seed({ eventId: 'e-7' });
        keep();
        await open('/try/t-1');
        expect(router.replace).toHaveBeenCalledWith('/events/e-7/feed?view=invitation');
        expect(trialKey('t-1')).toBeNull();
    });
});

describe('the editor', () => {
    const openEditor = async (user: typeof storyUser | null = null) => {
        server.seed({ details: DONE }, user && user.userId);
        if (!user) keep();
        return open('/try/t-1', user);
    };
    const gallery = () => blocks().find((block) => block.getAttribute('aria-label') === 'Gallery')!;
    const hideGallery = async () => {
        await tap(gallery());
        await tap(within(gallery()).getByRole('button', { name: sections.hide }));
    };

    it('has Publish, in the preview too, and none for an admin', async () => {
        await openEditor();
        expect(rowButtons()).toContain(publish);
        await tap(within(editRow()).getByRole('button', { name: en.InvitationEditor.preview }));
        expect(rowButtons()).toContain(publish);
        cleanup();
        await openEditor({ ...storyUser, role: 'ADMIN' });
        expect(rowButtons()).not.toContain(publish);
        expect(screen.getByText(adminNote)).toBeInTheDocument();
        expect(screen.queryByText(keptNote)).toBeNull();
        expect(screen.queryByText(savedNote)).toBeNull();
    }, 30_000);

    it('goes to sign in and back to the same invitation, with everything saved first', async () => {
        await openEditor();
        await hideGallery();
        server.refuse('PUT /api/invitation-trials/t-1', { status: 400 });
        await press(saveToAccount);
        expect(router.push).not.toHaveBeenCalled();
        await press(saveToAccount);
        expect(server.trials.get('t-1')!.revision).toBe(1);
        expect(router.push.mock.calls).toEqual([[routes.auth.login({ next: '/try/t-1' })]]);
    }, 30_000);

    it('saves what undo brings back after an autosave', async () => {
        await openEditor();
        await hideGallery();
        await press(publish);
        const hidden = server.trials.get('t-1')!.document;
        await tapBar(undo);
        await press(publish);
        expect(server.sent('PUT', /t-1$/)).toHaveLength(2);
        expect(server.trials.get('t-1')!.document).not.toEqual(hidden);
    }, 30_000);

    it('says why the server takes nothing more, and saves on another try', async () => {
        await openEditor();
        server.refuse('PUT /api/invitation-trials/t-1', { status: 409, errorCode: ERROR_CODES.INVITATION_TRIAL_PLAN_CHOSEN });
        await hideGallery();
        await press(publish);
        expect(screen.getByText(en.ApiErrors.invitationTrialPlanChosen)).toBeInTheDocument();
        await press(en.InvitationEditor.retry);
        expect(screen.queryByText(en.ApiErrors.invitationTrialPlanChosen)).toBeNull();
        expect(server.trials.get('t-1')!.revision).toBe(1);
    }, 30_000);

    it('opens the newer copy after changes in another tab', async () => {
        await openEditor();
        server.trials.get('t-1')!.revision = 5;
        server.trials.get('t-1')!.details = { ...DONE, title: 'Changed elsewhere' };
        await hideGallery();
        await press(publish);
        expect(screen.getByText(conflictTitle)).toBeInTheDocument();
        await press(conflictReload);
        expect(screen.queryByText(conflictTitle)).toBeNull();
        expect(blocks().length).toBeGreaterThan(0);
        expect(server.trials.get('t-1')!.revision).toBe(5);
    }, 30_000);

    it('moves to the account on signing in, with the same screen and its undo', async () => {
        const page = await openEditor();
        await hideGallery();
        const before = blocks()[0];
        server.state.user = storyUser.userId;
        await page.signIn();
        expect(blocks()[0]).toBe(before);
        expect(server.sent('POST', /claim$/)).toHaveLength(1);
        expect(server.trials.get('t-1')!.owned).toBe(true);
        expect(trialKey('t-1')).toBeNull();
        expect(screen.queryByText(keptNote)).toBeNull();
        expect(screen.getByText(savedNote)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: saveToAccount })).toBeNull();
        await press(publish);
        await tapBar(undo);
        await press(publish);
        expect(server.sent('PUT', /t-1$/).map(({ key }) => key)).toEqual([null, null]);
    }, 30_000);
});

describe('the guide', () => {
    it('answers newer changes in another tab with the same message', async () => {
        server.seed({ details: { ...DONE, setupMark: null } });
        keep();
        await open('/try/t-1');
        server.trials.get('t-1')!.revision = 5;
        fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: 'Eleni' } });
        await press('Continue');
        expect(screen.getByText(conflictTitle)).toBeInTheDocument();
        await press(conflictReload);
        await opened();
        expect(screen.queryByText(conflictTitle)).toBeNull();
        expect(screen.getAllByRole('textbox')[0]).toHaveValue('Anna');
    }, 30_000);

    it.each([
        [ERROR_CODES.INVITATION_TRIAL_LIMIT, en.ApiErrors.invitationTrialLimit],
        [ERROR_CODES.INVITATION_TRIALS_OFF, en.ApiErrors.invitationTrialsOff],
    ])(
        'says why nothing new can be started on a step that saves the design (%s)',
        async (errorCode, text) => {
            await open(NEW, storyUser);
            for (let skips = 0; skips < 3; skips++) await press('Skip');
            server.refuse('POST /api/invitation-trials', { status: 409, errorCode });
            fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: 'Come and dance' } });
            await press('Continue');
            expect(within(guide()!).getByRole('alert')).toHaveTextContent(text);
        },
        30_000,
    );

    it("says that photos are paused at an extra's photo", async () => {
        await open(NEW, storyUser);
        for (let skips = 0; skips < 4; skips++) await press('Skip');
        fireEvent.click(screen.getByRole('checkbox', { name: /couple/i }));
        await settle(100);
        server.refuse('POST /api/invitation-trials/t-1/images', { status: 409, errorCode: ERROR_CODES.INVITATION_TRIAL_UPLOADS_PAUSED });
        const [input] = document.querySelectorAll<HTMLInputElement>('input[type="file"]');
        fireEvent.change(input, { target: { files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] } });
        await settle(150);
        expect(within(guide()!).getByRole('alert')).toHaveTextContent(en.ApiErrors.invitationTrialUploadsPaused);
    }, 30_000);

    it('says the work is lost with the page when the browser keeps nothing', async () => {
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        await open(NEW);
        await nameCouple();
        expect(window.location.pathname).toBe('/try/t-1');
        fireEvent.click(screen.getAllByRole('button', { name: en.FeedPage.close })[0]);
        await settle(100);
        expect(screen.getByText(notRemembered)).toBeInTheDocument();
        expect(screen.queryByText(keptNote)).toBeNull();
    }, 30_000);
});

describe('the extras that cost more, in the guide', () => {
    const { heading, included } = en.PricedExtras;
    const { QR, WISHBOOK, FEED } = en.PlanNames.products;
    const premium = () => screen.getByRole('region', { name: heading });
    const tile = (name: string) => within(premium()).getByRole('checkbox', { name: new RegExp(`^${name}`) });
    const tileOf = (name: string) => screen.getByRole('checkbox', { name });
    const isTicked = (name: string) => tile(name).getAttribute('aria-checked') === 'true';
    const pick = async (name: string) => {
        fireEvent.click(tile(name));
        await settle(50);
    };
    const toExtras = async () => {
        for (let skips = 0; skips < 4; skips++) await press('Skip');
    };
    const stored = () => server.trials.get('t-1')!;
    const sections = () => (stored().document as InvitationDocument).sections;
    const tools = () => sections().flatMap((item) => (item.type === 'feedModule' && item.visible ? [item.data.module] : []));
    // The guide opens again, on what is stored.
    const reopen = async () => {
        cleanup();
        // Closing sends what was left to save.
        await settle(100);
        stored().details.setupMark = null;
        server.calls.length = 0;
        await open('/try/t-1');
        await toExtras();
    };
    // Started from the design, so it is laid out as the guide makes one.
    const openStored = async (extras: TrialExtra[] = [], plans = PRICED_PLANS) => {
        server = fakeTrialServer({ plans });
        await open(NEW);
        await nameCouple();
        stored().details.extras = extras;
        await reopen();
    };

    it('come after the free ones with their prices, the guest book only there', async () => {
        await openStored();
        const priced = within(premium()).getAllByRole('checkbox');
        expect(priced.map((item) => item.textContent)).toEqual([`${QR} +44€`, `${WISHBOOK} +34€`, `${FEED} +64€`]);
        expect(priced.map((item) => item.getAttribute('aria-checked'))).toEqual(['false', 'false', 'false']);
        expect(screen.getAllByRole('checkbox').slice(-3)).toEqual(priced);
        expect(screen.queryByRole('checkbox', { name: en.Modules.wishbook.name })).toBeNull();
    }, 30_000);

    it('have their own prices and one total where every price comes from a price table', async () => {
        await openStored([], COMBINATION_PLANS);
        const tagsOf = () =>
            within(premium())
                .getAllByRole('checkbox')
                .map((item) => item.textContent);
        expect(tagsOf()).toEqual([`${QR} 59€`, `${WISHBOOK} 49€`, `${FEED} From 89€`]);
        await pick(QR);
        const { discount, total, included } = en.PricedExtras;
        // The total is above every extra, where it stays while they scroll.
        const totalLine = screen.getByRole('status');
        expect(totalLine).toHaveTextContent(`${total} 119€${discount} −15€`);
        expect(totalLine.compareDocumentPosition(screen.getAllByRole('checkbox')[0])).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        expect(premium()).not.toHaveTextContent(total);
        expect(premium()).not.toHaveTextContent(discount);
        await pick(FEED);
        expect(tagsOf()).toEqual([`${QR} ${included}`, `${WISHBOOK} ${included}`, `${FEED} From 89€`]);
        expect(totalLine).toHaveTextContent(`${total} From 139€${discount} −25€`);
    }, 30_000);

    it('are stored once, with the rest, when the step is finished', async () => {
        await openStored();
        await pick(QR);
        await pick(WISHBOOK);
        expect([isTicked(QR), isTicked(WISHBOOK), isTicked(FEED)]).toEqual([true, true, false]);
        expect(server.sent('PUT', /t-1$/)).toEqual([]);
        await press('Continue');
        await waitFor(() => expect(screen.getByText(en.InvitationSetup.ready)).toBeInTheDocument());
        const [first] = server.sent('PUT', /t-1$/);
        expect(first.body).toMatchObject({ details: { extras: ['qr'] } });
        expect(tools()).toContain('wishbook');
        expect(stored().details.extras).toEqual(['qr']);
    }, 30_000);

    it('are stored with the form of another extra too', async () => {
        await openStored();
        await pick(QR);
        fireEvent.click(tileOf(en.InvitationEditor.sectionNames.faq));
        await settle(50);
        await press(en.InvitationEditor.tour.done);
        await waitFor(() => expect(stored().details.extras).toEqual(['qr']));
    }, 30_000);

    it('waits for the picks to be stored when nothing else changed, and keeps none that were refused', async () => {
        await openStored();
        // What the step itself takes out is saved first.
        await press('Continue');
        await reopen();
        await pick(QR);
        server.refuse('PUT /api/invitation-trials/t-1', { status: 409, errorCode: ERROR_CODES.INVITATION_TRIAL_PLAN_CHOSEN });
        await press('Continue');
        expect(within(guide()!).getByRole('alert')).toHaveTextContent(en.ApiErrors.invitationTrialPlanChosen);
        expect(isTicked(QR)).toBe(true);
        await press('Skip');
        await settle(1500);
        expect(stored().details.extras).toEqual([]);
    }, 30_000);

    it('are left as they were by Skip, and by closing without saving after a warning', async () => {
        await openStored(['qr']);
        expect(isTicked(QR)).toBe(true);
        await pick(QR);
        await pick(FEED);
        await press(en.FeedPage.close);
        const leave = screen.getByRole('button', { name: en.InvitationEditor.leave });
        fireEvent.click(leave);
        await settle(1500);
        expect(stored().details.extras).toEqual(['qr']);
        await reopen();
        expect(isTicked(QR)).toBe(true);
        await pick(QR);
        await press('Skip');
        await settle(1500);
        expect(stored().details.extras).toEqual(['qr']);
    }, 30_000);

    it('come with Social Feed, where only the guest book is still to be added', async () => {
        await openStored(['socialFeed']);
        expect([isTicked(QR), isTicked(WISHBOOK), isTicked(FEED)]).toEqual([true, false, true]);
        expect(tile(QR)).toHaveTextContent(included);
        expect(tile(WISHBOOK)).toHaveTextContent(included);
        expect(tile(QR)).toHaveAttribute('aria-disabled', 'true');
        await pick(QR);
        expect(isTicked(QR)).toBe(true);
        await pick(WISHBOOK);
        expect(isTicked(WISHBOOK)).toBe(true);
        expect(tile(WISHBOOK)).toHaveTextContent(included);
        await press('Continue');
        expect(tools()).toContain('wishbook');
    }, 30_000);

    it('take the guest book out again', async () => {
        await openStored();
        await pick(WISHBOOK);
        await press('Continue');
        expect(tools()).toContain('wishbook');
        await reopen();
        expect(isTicked(WISHBOOK)).toBe(true);
        await pick(WISHBOOK);
        await press('Continue');
        expect(tools()).not.toContain('wishbook');
    }, 30_000);

    it("take the guests' photos off the page with the QR", async () => {
        await openStored();
        stored().document = { ...(stored().document as InvitationDocument), sections: [...sections(), feedModuleSection('gallery')] };
        await reopen();
        expect(isTicked(QR)).toBe(true);
        await pick(QR);
        expect(isTicked(QR)).toBe(false);
        await press('Continue');
        expect(tools()).not.toContain('gallery');
    }, 30_000);

    it('are not there where none is sold: the guest book the plan has stays with the free ones', async () => {
        const plan = eventPlan('INV', ['save_my_date', 'rsvp', 'schedule', 'wishbook'], { product: 'INVITATION' });
        await openStored([], [plan]);
        expect(screen.queryByText(heading)).toBeNull();
        expect(screen.getByRole('checkbox', { name: en.Modules.wishbook.name })).toBeInTheDocument();
    }, 30_000);
});

describe('before the first photo', () => {
    const picker = () => document.querySelector<HTMLInputElement>('input[type="file"]')!;
    const consent = () => screen.queryByRole('checkbox', { name: /18/ });
    const pick = async (name: string) => {
        fireEvent.change(picker(), { target: { files: [new File(['x'], name, { type: 'image/jpeg' })] } });
        await settle(150);
    };
    const toPhotoStep = async () => {
        await nameCouple();
        fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: '2099-07-04' } });
        fireEvent.change(document.querySelector('input[type="time"]')!, { target: { value: '18:00' } });
        await press('Continue');
        await waitFor(() => expect(picker()).toBeInTheDocument());
    };

    it('asks for the documents once, and sends the answer with the photo', async () => {
        await open(NEW);
        await toPhotoStep();
        const clicked = vi.fn();
        picker().addEventListener('click', (event) => clicked(event.defaultPrevented));

        fireEvent.click(picker());
        await settle(100);
        expect(consent()).toBeInTheDocument();
        expect(clicked).toHaveBeenLastCalledWith(true);
        const go = screen.getAllByRole('button', { name: 'Continue', hidden: true }).at(-1)!;
        expect(go).toBeDisabled();
        fireEvent.click(consent()!);
        await waitFor(() => expect(go).toBeEnabled());
        // The picker opens in that same tap.
        fireEvent.click(go);
        expect(clicked).toHaveBeenLastCalledWith(false);
        await settle(100);
        expect(consent()).toBeNull();

        await pick('a.jpg');
        const [{ body, path }] = server.sent('POST', /images$/);
        expect(path).toBe('/api/invitation-trials/t-1/images');
        const form = body as FormData;
        expect([form.get('purpose'), form.get('adultConfirmed'), form.get('acceptedTermsVersion'), form.get('acceptedGuidelinesVersion')]).toEqual([
            'COVER',
            'true',
            '7',
            '7',
        ]);

        fireEvent.click(picker());
        expect(clicked).toHaveBeenLastCalledWith(false);
        expect(consent()).toBeNull();
        await pick('b.jpg');
        expect((server.sent('POST', /images$/)[1].body as FormData).get('adultConfirmed')).toBeNull();
    }, 30_000);

    it('opens nothing when it is refused', async () => {
        await open(NEW);
        await toPhotoStep();
        const clicked = vi.fn();
        picker().addEventListener('click', (event) => clicked(event.defaultPrevented));
        fireEvent.click(picker());
        await settle(100);
        const cancel = screen.getAllByRole('button', { name: en.OAuthSignupAcceptance.cancel, hidden: true }).at(-1)!;
        fireEvent.click(cancel);
        await settle(100);
        expect(consent()).toBeNull();
        expect(guide()).toBeInTheDocument();
        expect(clicked.mock.calls).toEqual([[true]]);
        expect(server.sent('POST', /images$/)).toEqual([]);
    }, 30_000);

    it('closes with Escape and leaves the guide open', async () => {
        await open(NEW);
        await toPhotoStep();
        fireEvent.click(picker());
        await settle(100);
        fireEvent.keyDown(consent()!, { key: 'Escape' });
        await settle(100);
        expect(consent()).toBeNull();
        expect(guide()).toBeInTheDocument();
        expect(picker()).toBeInTheDocument();
    }, 30_000);

    it('asks nothing of an account', async () => {
        await open(NEW, storyUser);
        await toPhotoStep();
        fireEvent.click(picker());
        await settle(50);
        expect(consent()).toBeNull();
        await pick('a.jpg');
        expect((server.sent('POST', /images$/)[0].body as FormData).get('adultConfirmed')).toBeNull();
    }, 30_000);
});
