import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { storyAppConfig, storyEvent, storyHostMember, storyModules } from '@/.storybook/fixtures';
import { InvitationSetup } from '@/components/feed/setup/InvitationSetup';
import { eventKeys } from '@/hooks/useEvent';
import { COMBINATION_PLANS } from '@/lib/__fixtures__/eventPlans';
import { ApiError } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { readFeedLayout } from '@/lib/feedLayout';
import { everySection } from '@/lib/feedStarterSections';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import { routes } from '@/lib/routes';
import en from '@/messages/en.json';

const mocks = vi.hoisted(() => ({
    get: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    config: vi.fn(),
    push: vi.fn(),
    layout: {} as object,
    member: {} as object,
    isPrimary: true,
}));

vi.mock('@/lib/api/client', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/api/client')>();
    return { ...actual, api: { ...actual.api, get: mocks.get, put: mocks.put, patch: mocks.patch, publicGet: mocks.config } };
});
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock('@/hooks/useFeedLayout', () => ({ useFeedLayout: () => mocks.layout }));
vi.mock('@/hooks/useIsPrimaryHost', () => ({ useIsPrimaryHost: () => mocks.isPrimary }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock('@/hooks/useOverlayHistory', () => ({ useOverlayHistory: () => ({ requestClose: () => undefined }) }));
vi.mock('@/providers/EventProvider', () => ({ useActiveMember: () => mocks.member }));
// The picture has its own stories.
vi.mock('@/components/feed/setup/SetupStage', () => ({ SetupStage: () => null }));
vi.mock('@/hooks/useInvitationSetupPicture', () => ({ useInvitationSetupPicture: () => ({}) }));

const event = storyEvent({ title: 'Eleni & Nikos', modules: storyModules(['save_my_date', 'member_roles']) });
const ROLES = {
    allowCustom: false,
    customLocked: false,
    roles: [{ roleKey: 'BRIDE', label: { en: 'Bride', el: 'Νύφη' }, emoji: null, maxHolders: 1, holders: 0, available: true }],
};

const offer = (planTierCode: string, payableAmountMinor: number) => ({
    planTierCode,
    currency: 'EUR',
    options: [{ coverageOptionId: `${planTierCode}-12`, months: 12, payableAmountMinor }],
});
const OFFERS = [offer('WEDDING_INVITATION_QR', 4400), offer('WEDDING_INVITATION_BOOK', 3400), offer('WEDDING_ALL_100', 6400)];

// Each request for the roles, answered by the test.
let asked: { answer: (roles: typeof ROLES) => void; fail: () => void }[] = [];
// Queries tell their readers a moment later.
const settle = (change: () => void) =>
    act(async () => {
        change();
        await new Promise((resolve) => setTimeout(resolve, 20));
    });
const answerLast = (how: 'answer' | 'fail') => settle(() => (how === 'fail' ? asked.at(-1)?.fail() : asked.at(-1)?.answer(ROLES)));

async function open(shown: EventDetailResponseDto = event) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    // The feed has loaded the event by then.
    client.setQueryData(eventKeys.detail(event.id), shown);
    render(
        <QueryClientProvider client={client}>
            <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
                <InvitationSetup event={shown} hasSwitch onClose={vi.fn()} />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    await vi.waitFor(() => expect(asked).toHaveLength(1));
    return client;
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
    asked = [];
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            disconnect() {}
            unobserve() {}
        },
    );
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }));
    mocks.member = storyHostMember;
    mocks.layout = { ...readFeedLayout(null, event.theme, { promptText: '', sections: everySection(event, sectionCopy('en')) }), isLoaded: true };
    mocks.isPrimary = true;
    [mocks.get, mocks.put, mocks.patch, mocks.config, mocks.push].forEach((mock) => mock.mockReset());
    mocks.config.mockResolvedValue({ ...storyAppConfig, planTiers: COMBINATION_PLANS });
    mocks.put.mockImplementation(async (_url: string, body: { revision: number }) => ({ ...body, revision: body.revision + 1 }));
    mocks.patch.mockImplementation(async (_url: string, body: object) => ({ ...event, ...body }));
    mocks.get.mockImplementation((url: string) => {
        if (url === endpoints.events.byId(event.id)) return Promise.resolve(event);
        if (url === endpoints.events.billing(event.id)) return Promise.resolve({ planTierCode: 'WEDDING_INVITATION', orders: [] });
        if (url === endpoints.events.upgradeOptions(event.id)) return Promise.resolve(OFFERS);
        if (!url.includes('member-roles')) return Promise.resolve([]);
        return new Promise((resolve, reject) => {
            asked.push({ answer: resolve, fail: () => reject(new ApiError(500, {})) });
        });
    });
});
afterEach(cleanup);

describe('the setup wizard while it loads', () => {
    it('waits for the roles, then starts with them', async () => {
        await open();
        expect(screen.queryByRole('dialog')).toBeNull();
        await answerLast('answer');
        expect(screen.getByRole('radio', { name: 'Bride' })).toBeTruthy();
    });

    it("stays open, with what was typed, while roles that couldn't be loaded are asked for again", async () => {
        const client = await open();
        await answerLast('fail');
        press('Skip');
        const [name] = screen.getAllByRole<HTMLInputElement>('textbox', { name: 'Name' });
        fireEvent.change(name, { target: { value: 'Maria' } });
        // As a returning connection or the partner's answer does.
        await settle(() => void client.invalidateQueries({ queryKey: ['events', event.id] }));
        expect(asked).toHaveLength(2);
        expect(screen.getAllByRole<HTMLInputElement>('textbox', { name: 'Name' })[0].value).toBe('Maria');
        await answerLast('answer');
        expect(screen.getAllByRole<HTMLInputElement>('textbox', { name: 'Name' })[0].value).toBe('Maria');
        press('Back');
        expect(screen.getByRole('radio', { name: 'Bride' })).toBeTruthy();
    });

    it('shows the roles in place once a new try finds them', async () => {
        await open();
        await answerLast('fail');
        press(en.MemberRoles.loadFailed);
        await screen.findByRole('button', { name: en.MemberRoles.loading });
        await answerLast('answer');
        expect(screen.getByRole('radio', { name: 'Bride' })).toBeTruthy();
    });
});

describe('the extras a paid event can still add', () => {
    const { QR, WISHBOOK } = en.PlanNames.products;
    const openExtras = async (shown?: EventDetailResponseDto) => {
        await open(shown);
        await answerLast('answer');
        for (let skips = 0; skips < 5; skips++) press('Skip');
        await settle(() => undefined);
    };
    const premium = () => screen.queryByRole('region', { name: en.PricedExtras.heading });
    const layouts = () => mocks.put.mock.calls.filter(([url]) => url === endpoints.events.feedLayout(event.id));
    const tapQr = () => settle(() => press(`${QR} +44€`));
    const marks = () => mocks.patch.mock.calls.filter(([, body]) => 'brandingSettings' in (body as object));

    it('saves the step, then opens the payment for the difference', async () => {
        await openExtras();
        const tiles = within(premium()!).getAllByRole('button');
        expect(tiles.map((item) => item.textContent)).toEqual([`${QR} +44€`, `${WISHBOOK} +34€`, 'Social Feed +64€']);
        await tapQr();
        await vi.waitFor(() => expect(mocks.push).toHaveBeenCalledTimes(1));
        expect(mocks.push).toHaveBeenCalledWith(
            routes.events.checkoutReview(event.id, 'upgrade', { code: 'WEDDING_INVITATION_QR', option: 'WEDDING_INVITATION_QR-12' }),
        );
        // What wasn't ticked is gone from what was saved.
        expect(layouts()).toHaveLength(1);
        const { document: sent } = layouts()[0][1] as { document: { sections: { type: string }[] } };
        expect(sent.sections.map(({ type }) => type)).not.toContain('faq');
        // What was ticked is the host's choice: the guide doesn't open again after the payment and ask for it anew.
        expect(premium()).toBeInTheDocument();
        expect(marks()).toHaveLength(1);
    });

    it('stays when the step could not be saved', async () => {
        await openExtras();
        mocks.put.mockRejectedValue(new ApiError(500, {}));
        await tapQr();
        expect(await screen.findByRole('alert')).toBeInTheDocument();
        expect(mocks.push).not.toHaveBeenCalled();
        expect(marks()).toEqual([]);
    });

    it("are not there for a co-host, nor on an event that isn't paid", async () => {
        mocks.isPrimary = false;
        await openExtras();
        expect(premium()).toBeNull();
        cleanup();
        asked = [];
        mocks.isPrimary = true;
        await openExtras({ ...event, status: 'DRAFT' });
        expect(premium()).toBeNull();
        expect(mocks.get.mock.calls.map(([url]) => url as string)).not.toContain(endpoints.events.upgradeOptions(event.id));
    });
});
