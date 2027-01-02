import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCreateEventFormController } from '@/hooks/useCreateEventFormController';
import { COMBINATION_PLANS, eventPlanOptions, TABLE_PLANS } from '@/lib/__fixtures__/eventPlans';
import { planRequirementsOf } from '@/lib/__fixtures__/planRequirements';
import { ApiError } from '@/lib/api/client';
import { ERROR_CODES } from '@/lib/api/errors';
import { readCreateEventCheckout } from '@/lib/createEventSteps';
import { readCreateEventWizardDraft, writeCreateEventWizardDraft } from '@/lib/createEventWizardDraft';
import { saveDraftFeedTheme } from '@/lib/draftFeedTheme';
import type { PricedExtraId } from '@/lib/invitationExtras';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { showsSaveMyDate } from '@/lib/saveMyDateRelease';
import { type CreateEventTrial, CreateEventTrialContext } from '@/providers/createEvent/CreateEventTrialContext';

const params = vi.hoisted(() => ({ current: new URLSearchParams() }));
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const auth = vi.hoisted(() => ({
    current: { isAuthenticated: false, isBootstrapping: false, user: null as null | { emailVerified: boolean | null; role: string } },
}));
const plansEnabled = vi.hoisted(() => ({ calls: [] as unknown[][], data: [] as unknown[] }));
const checkout = vi.hoisted(() => ({ consentSatisfied: false, create: vi.fn(), post: vi.fn(), navigateToCheckout: vi.fn(), previewCode: vi.fn() }));
const config = vi.hoisted(() => ({ modules: [] as { moduleKey: string; isEnabled: boolean }[] }));
const smd = vi.hoisted(() => ({ result: { status: 'saved' } as { status: string; error?: unknown }, calls: [] as unknown[] }));
const pending = vi.hoisted(() => ({ remembered: [] as [string, string][] }));
const themeCard = vi.hoisted(() => ({
    slug: 'gamos-001',
    name: 'Γάμος 001',
    cardColor: null,
    illustrationUrl: null,
    titleFontFamily: null,
    titleColor: null,
}));

vi.mock('next/navigation', () => ({ useRouter: () => router, useSearchParams: () => params.current, usePathname: () => '/' }));
vi.mock('next-intl', () => ({ useTranslations: () => Object.assign((key: string) => key, { has: () => false }), useLocale: () => 'en' }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => auth.current }));
vi.mock('@/hooks/useMe', () => ({ useMe: () => ({}) }));
vi.mock('@/hooks/useAppConfig', () => ({
    useAppConfig: () => ({
        data: {
            eventTypes: [
                { eventTypeKey: 'WEDDING', isEnabled: true },
                { eventTypeKey: 'BAPTISM', isEnabled: true },
            ],
            modules: config.modules,
            media: null,
            coverage: {},
        },
        refetch: vi.fn(),
    }),
}));
vi.mock('@/hooks/usePlanTiersForEventType', () => ({
    usePlanTiersForEventType: (...args: unknown[]) => {
        plansEnabled.calls.push(args);
        return { data: plansEnabled.data, isLoading: false, refetch: vi.fn() };
    },
}));
vi.mock('@/hooks/useEventTheme', () => ({ useThemePresetsForType: () => ({ data: undefined, isLoading: false, error: null, refetch: vi.fn() }) }));
vi.mock('@/hooks/useEvent', () => ({
    useCreateEvent: () => ({ mutateAsync: checkout.create, reset: vi.fn(), isPending: false, error: null }),
    useUpdateEvent: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock('@/hooks/useBilling', () => ({ usePreviewCreateEventCode: () => ({ mutateAsync: checkout.previewCode, reset: vi.fn(), isPending: false }) }));
vi.mock('@/hooks/useGift', () => ({ useSaveGift: () => ({ mutateAsync: vi.fn(), isPending: false }) }));
vi.mock('@/hooks/useWithdrawalConsent', () => ({
    useWithdrawalConsent: () => ({
        consentSatisfied: checkout.consentSatisfied,
        requestsImmediateStart: true,
        acknowledgesWithdrawalTerms: true,
        termsVersion: 'v1',
        handleCheckoutError: () => false,
    }),
}));
vi.mock('@/hooks/usePartnerBrandingConsent', () => ({ usePartnerBrandingConsent: () => ({ satisfied: true, requestFields: {} }) }));
vi.mock('@/hooks/useApiErrorMessage', () => ({ useApiErrorMessage: () => () => 'error' }));
vi.mock('@/lib/api/client', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/api/client')>()),
    api: { get: vi.fn(), put: vi.fn(), post: checkout.post },
}));
vi.mock('@/lib/billing', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/billing')>()),
    navigateToCheckout: checkout.navigateToCheckout,
}));
vi.mock('@/lib/draftFeedTheme', () => ({
    saveDraftFeedTheme: vi.fn(async (args: unknown) => {
        smd.calls.push(args);
        return smd.result;
    }),
}));
vi.mock('@/hooks/useInvitationThemeCards', () => ({
    useInvitationThemeCards: (_type: string, { enabled }: { enabled: boolean }) => ({
        cards: enabled ? [themeCard] : [],
        fontFaces: '',
        isLoading: false,
    }),
    fetchInvitationTheme: vi.fn(),
}));
vi.mock('@/lib/pendingFeedTheme', () => ({
    rememberPendingFeedTheme: (id: string, slug: string) => pending.remembered.push([id, slug]),
    forgetPendingFeedTheme: (id: string) => {
        pending.remembered = pending.remembered.filter(([eventId]) => eventId !== id);
    },
}));

let queryClient: QueryClient;
function wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

const savedDraft = {
    run: 'r1',
    step: 'details' as const,
    eventType: 'BAPTISM' as const,
    planCode: 'BASIC',
    durationPicks: {},
    title: 'Eleni',
    startAt: '',
    timezone: 'Europe/Athens',
    locationName: 'Church',
    locationAddress: '',
    mapsUrl: '',
    themePresetId: null,
    saveMyDateThemeSlug: null,
    gift: { isGift: false, details: { recipientLabel: '', giverDisplayName: '', recipientEmail: '' } },
    checkoutCode: '',
};

// A saved date a month from now, as the datetime-local field keeps it.
const IN_A_MONTH = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);

beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/?create=1&run=r1');
    params.current = new URLSearchParams('create=1&run=r1');
    plansEnabled.calls = [];
    plansEnabled.data = [];
    config.modules = [];
    auth.current = { isAuthenticated: false, isBootstrapping: false, user: null };
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    checkout.consentSatisfied = false;
    checkout.create.mockResolvedValue({ id: 'e1', eventType: 'WEDDING', createdAt: '2026-12-19T10:00:00Z' });
    checkout.post.mockResolvedValue({});
    smd.result = { status: 'saved' };
    smd.calls = [];
    pending.remembered = [];
});

afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
});

describe('useCreateEventFormController in wizard mode', () => {
    it('starts from the saved answers', () => {
        writeCreateEventWizardDraft({
            run: 'r1',
            step: 'details',
            eventType: 'BAPTISM',
            planCode: 'BASIC',
            durationPicks: {},
            title: 'Eleni',
            startAt: '',
            timezone: 'Europe/Athens',
            locationName: 'Church',
            locationAddress: '',
            mapsUrl: '',
            themePresetId: null,
            saveMyDateThemeSlug: null,
            gift: { isGift: false, details: { recipientLabel: '', giverDisplayName: '', recipientEmail: '' } },
            checkoutCode: '',
        });
        const { result } = renderHook(() => useCreateEventFormController({ mode: 'wizard' }), { wrapper });
        expect(result.current.title).toBe('Eleni');
        expect(result.current.locationName).toBe('Church');
        expect(result.current.selectedEventType).toBe('BAPTISM');
    });

    it("lets a link's type win, dropping answers for another type", () => {
        writeCreateEventWizardDraft({
            run: 'r1',
            step: 'details',
            eventType: 'BAPTISM',
            planCode: 'BASIC',
            durationPicks: {},
            title: 'Eleni',
            startAt: '',
            timezone: 'Europe/Athens',
            locationName: '',
            locationAddress: '',
            mapsUrl: '',
            themePresetId: null,
            saveMyDateThemeSlug: null,
            gift: { isGift: false, details: { recipientLabel: '', giverDisplayName: '', recipientEmail: '' } },
            checkoutCode: '',
        });
        params.current = new URLSearchParams('create=1&run=r1&type=wedding');
        const { result } = renderHook(() => useCreateEventFormController({ mode: 'wizard' }), { wrapper });
        expect(result.current.selectedEventType).toBe('WEDDING');
        expect(result.current.title).toBe('');
    });

    it('saves what the host types', () => {
        const { result } = renderHook(() => useCreateEventFormController({ mode: 'wizard' }), { wrapper });
        act(() => result.current.onTitleChange({ target: { value: 'Our wedding' } } as React.ChangeEvent<HTMLInputElement>));
        expect(readCreateEventWizardDraft()?.title).toBe('Our wedding');
    });

    it('asks for plans while signed out', () => {
        renderHook(() => useCreateEventFormController({ mode: 'wizard' }), { wrapper });
        expect(plansEnabled.calls.at(-1)).toEqual(['WEDDING', true, true]);
    });

    it('writes the step into the entry it opened on, so Back to that entry shows that step', () => {
        renderHook(() => useCreateEventFormController({ mode: 'wizard' }), { wrapper });
        expect(window.location.search).toBe('?create=1&run=r1&step=type');
    });

    it('leaves the URL alone when it already names the step', () => {
        window.history.replaceState(null, '', '/?create=1&run=r1&step=plan');
        params.current = new URLSearchParams('create=1&run=r1&step=plan');
        const replace = vi.spyOn(window.history, 'replaceState');
        renderHook(() => useCreateEventFormController({ mode: 'wizard' }), { wrapper });
        expect(replace).not.toHaveBeenCalled();
        replace.mockRestore();
    });

    it('moves between steps without the router', () => {
        const { result } = renderHook(() => useCreateEventFormController({ mode: 'wizard' }), { wrapper });
        act(() => result.current.goToPlan());
        expect(router.push).not.toHaveBeenCalled();
        expect(window.location.search).toContain('step=plan');
    });

    it('saves nothing in the old flow', () => {
        const { result } = renderHook(() => useCreateEventFormController(), { wrapper });
        act(() => result.current.onTitleChange({ target: { value: 'Our wedding' } } as React.ChangeEvent<HTMLInputElement>));
        expect(readCreateEventWizardDraft()).toBeNull();
        expect(plansEnabled.calls.at(-1)).toEqual(['WEDDING', false, false]);
    });

    it('shows the account step to a guest, between details and review', () => {
        const { result } = renderHook(() => useCreateEventFormController({ mode: 'wizard' }), { wrapper });
        expect(result.current.steps).toEqual(['type', 'plan', 'details', 'account', 'overview']);
    });

    it('has no account step for a verified host', () => {
        auth.current = { isAuthenticated: true, isBootstrapping: false, user: { emailVerified: true, role: 'USER' } };
        const { result } = renderHook(() => useCreateEventFormController({ mode: 'wizard' }), { wrapper });
        expect(result.current.steps).not.toContain('account');
    });

    it('keeps the account step in the count once it was shown', () => {
        auth.current = { isAuthenticated: true, isBootstrapping: false, user: { emailVerified: true, role: 'USER' } };
        writeCreateEventWizardDraft({ ...savedDraft, accountStepShown: true });
        const { result } = renderHook(() => useCreateEventFormController({ mode: 'wizard' }), { wrapper });
        expect(result.current.steps).toContain('account');
    });

    it('sends an unverified account from review to the account step', () => {
        const option = { id: 'QR-6', kind: 'INITIAL', months: 6, priceAmountMinor: 4_900, promoPriceAmountMinor: null, sortOrder: 0, active: true };
        plansEnabled.data = [
            {
                code: 'QR',
                name: 'QR',
                moduleKeys: ['gallery'],
                requirements: planRequirementsOf(['gallery']),
                coverageOptions: [option],
                initialOptions: [option],
            },
        ];
        writeCreateEventWizardDraft({
            ...savedDraft,
            step: 'overview',
            eventType: 'WEDDING',
            planCode: 'QR',
            startAt: IN_A_MONTH,
            locationAddress: 'Athens',
        });
        window.history.replaceState(null, '', '/?create=1&run=r1&step=overview');
        params.current = new URLSearchParams('create=1&run=r1&step=overview');
        auth.current = { isAuthenticated: true, isBootstrapping: false, user: { emailVerified: false, role: 'USER' } };

        renderHook(() => useCreateEventFormController({ mode: 'wizard' }), { wrapper });

        expect(window.location.search).toContain('step=account');
    });

    it('never shows the account step in the old flow', () => {
        const { result } = renderHook(() => useCreateEventFormController({ mode: 'legacy' }), { wrapper });
        expect(result.current.steps).not.toContain('account');
    });
});

describe('the product in the wizard', () => {
    function open(search: string) {
        window.history.replaceState(null, '', `/?create=1&run=r1${search}`);
        params.current = new URLSearchParams(window.location.search);
        return renderHook(() => useCreateEventFormController({ mode: 'wizard' }), { wrapper });
    }
    beforeEach(() => {
        plansEnabled.data = TABLE_PLANS;
    });

    it("opens the plan step on the link's product, in any case", () => {
        const { result } = open('&type=wedding&product=qr_wishbook');
        expect(result.current.step).toBe('plan');
        expect(result.current.selectedCode).toBe('WEDDING_QR_WISHBOOK');
        expect(readCreateEventWizardDraft()?.product).toBe('QR_WISHBOOK');
    });

    it('stays on the type step when the link names only a product, and keeps it for later', () => {
        writeCreateEventWizardDraft({ ...savedDraft, eventType: 'WEDDING', planCode: 'WEDDING_FEED_100', step: 'details' });
        const { result } = open('&product=ALL');
        expect(result.current.step).toBe('type');
        act(() => result.current.onSelectEventType('BAPTISM'));
        expect(result.current.selectedCode).toBe('WEDDING_ALL_100');
    });

    it('takes a plan in the link over its product', () => {
        expect(open('&type=wedding&product=ALL&plan=WEDDING_FEED_200').result.current.selectedCode).toBe('WEDDING_FEED_200');
        expect(open('&type=wedding&product=ALL&plan=GONE').result.current.selectedCode).toBe('WEDDING_ALL_100');
    });

    it("falls back to today's plan for a product not on sale", () => {
        const today = open('&type=wedding').result.current.selectedCode;
        plansEnabled.data = TABLE_PLANS.filter((plan) => plan.product !== 'QR');
        expect(open('&type=wedding&product=QR').result.current.selectedCode).toBe(today);
        expect(open('&type=wedding&product=CAKE').result.current.selectedCode).toBe(today);
    });

    it('says what the event type does not sell of a link, until something else is picked', () => {
        const noFeed = COMBINATION_PLANS.filter((plan) => plan.product !== 'FEED' && plan.product !== 'ALL');
        plansEnabled.data = noFeed;
        const { result } = open('&type=wedding&product=ALL');
        expect(result.current).toMatchObject({ selectedCode: 'WEDDING_INVITATION', missingProducts: ['FEED'] });
        act(() => result.current.onSelectPlan('WEDDING_QR'));
        expect(result.current).toMatchObject({ selectedCode: 'WEDDING_QR', missingProducts: [] });
    });

    it('says it too when the event type changes, and forgets it with one that sells it', () => {
        plansEnabled.data = COMBINATION_PLANS;
        const { result, rerender } = open('&type=wedding&product=FEED');
        expect(result.current).toMatchObject({ selectedCode: 'WEDDING_FEED_100', missingProducts: [] });
        plansEnabled.data = COMBINATION_PLANS.filter((plan) => plan.product === 'INVITATION');
        act(() => result.current.onSelectEventType('BAPTISM'));
        rerender();
        expect(result.current.missingProducts).toEqual(['FEED']);
        plansEnabled.data = COMBINATION_PLANS;
        act(() => result.current.onSelectEventType('WEDDING'));
        rerender();
        expect(result.current).toMatchObject({ selectedCode: 'WEDDING_FEED_100', missingProducts: [] });
    });

    it('keeps the saved size only when the link asks for the same product', () => {
        writeCreateEventWizardDraft({ ...savedDraft, eventType: 'WEDDING', product: 'ALL', planCode: 'WEDDING_ALL_300' });
        expect(open('&type=wedding&product=ALL').result.current.selectedCode).toBe('WEDDING_ALL_300');
        writeCreateEventWizardDraft({ ...savedDraft, eventType: 'WEDDING', product: 'ALL', planCode: 'WEDDING_ALL_300' });
        expect(open('&type=wedding&product=FEED').result.current.selectedCode).toBe('WEDDING_FEED_100');
    });

    it('remembers a product only once it was chosen', () => {
        const { result } = open('');
        expect(readCreateEventWizardDraft()?.product).toBeNull();
        act(() => result.current.onSelectPlan('WEDDING_ALL_200'));
        expect(readCreateEventWizardDraft()?.product).toBe('ALL');
        act(() => result.current.onSelectEventType('BAPTISM'));
        expect(result.current.selectedCode).toBe('WEDDING_ALL_100');
    });

    it("takes the link's choices out of the URL, so a reload keeps what was picked since", () => {
        const { result, unmount } = open('&type=wedding&product=FEED&code=SPRING');
        expect(window.location.search).toBe('?create=1&run=r1&step=plan');
        act(() => result.current.onSelectPlan('WEDDING_ALL_200'));
        unmount();

        params.current = new URLSearchParams(window.location.search);
        const again = renderHook(() => useCreateEventFormController({ mode: 'wizard' }), { wrapper }).result.current;
        expect(again).toMatchObject({ step: 'plan', selectedEventType: 'WEDDING', selectedCode: 'WEDDING_ALL_200', checkoutCode: 'SPRING' });
    });

    it('reads what a plan contains without the features switched off in admin, as the landing pages do', () => {
        config.modules = ['posts', 'gallery'].map((moduleKey) => ({ moduleKey, isEnabled: true }));
        config.modules.push({ moduleKey: 'save_my_date', isEnabled: false });
        const { id: _id, ...feed } = TABLE_PLANS[1];
        plansEnabled.data = [{ ...feed, product: null, moduleKeys: ['posts', 'gallery', 'save_my_date'] }];
        const { result } = open('&type=wedding&product=FEED');
        expect(result.current.eventPlans[0].moduleKeys).toEqual(['posts', 'gallery']);
        act(() => result.current.onSelectPlan(feed.code));
        expect(readCreateEventWizardDraft()?.product).toBe('FEED');
    });

    describe('with a code applied', () => {
        async function applied() {
            checkout.previewCode.mockResolvedValue({ payableAmountMinor: 100, currency: 'EUR' });
            const opened = open('&type=wedding&product=FEED&code=SPRING');
            await act(async () => opened.result.current.applyCheckoutCode());
            expect(opened.result.current).toMatchObject({ appliedCheckoutCode: 'SPRING', checkoutCodePreview: { payableAmountMinor: 100 } });
            return opened;
        }
        const dropped = { appliedCheckoutCode: null, checkoutCodePreview: null };

        it('drops the discount and keeps the typed code when the product changes', async () => {
            const { result } = await applied();
            act(() => result.current.onSelectPlan('WEDDING_ALL_100'));
            expect(result.current).toMatchObject({ ...dropped, checkoutCode: 'SPRING' });
        });

        it('drops the discount when the event type changes', async () => {
            const { result } = await applied();
            act(() => result.current.onSelectEventType('BAPTISM'));
            expect(result.current).toMatchObject(dropped);
        });

        it('drops the discount when its plan leaves the sale and another size takes its place', async () => {
            const { result, rerender } = await applied();
            plansEnabled.data = TABLE_PLANS.filter((plan) => plan.code !== 'WEDDING_FEED_100');
            rerender();
            expect(result.current).toMatchObject({ ...dropped, selectedCode: 'WEDDING_FEED_200', checkoutCode: 'SPRING' });
        });
    });

    it('asks for the date and place on every product', () => {
        for (const plan of TABLE_PLANS) {
            const { result, unmount } = open(`&type=wedding&plan=${plan.code}`);
            expect(result.current).toMatchObject({ selectedCode: plan.code, asksDate: true, asksVenue: true });
            unmount();
        }
    });
});

describe('the invitation and its extras in the wizard', () => {
    const YEAR_AND_HALF = COMBINATION_PLANS.map((plan) => {
        const [{ priceAmountMinor }] = plan.initialOptions;
        const lengths: [number, number][] = [
            [6, priceAmountMinor - 2000],
            [12, priceAmountMinor],
        ];
        return { ...plan, moduleKeys: [...new Set([...plan.moduleKeys, 'rsvp', 'schedule'])], initialOptions: eventPlanOptions(plan.code, lengths) };
    });
    const repriced = (code: string, durations: [number, number][]) =>
        YEAR_AND_HALF.map((plan) => (plan.code === code ? { ...plan, initialOptions: eventPlanOptions(code, durations) } : plan));

    function open(search: string, trial?: Partial<CreateEventTrial>) {
        window.history.replaceState(null, '', `/?create=1&run=r1${search}`);
        params.current = new URLSearchParams(window.location.search);
        const design = trial
            ? ({
                  id: 't-1',
                  eventType: 'WEDDING',
                  used: [],
                  extras: [],
                  details: EMPTY_TRIAL_DETAILS,
                  published: null,
                  texts: {},
                  ...trial,
              } as unknown as CreateEventTrial)
            : null;
        return renderHook(() => useCreateEventFormController({ mode: 'wizard' }), {
            wrapper: ({ children }) => <CreateEventTrialContext.Provider value={design}>{wrapper({ children })}</CreateEventTrialContext.Provider>,
        });
    }
    beforeEach(() => {
        plansEnabled.data = YEAR_AND_HALF;
    });

    it.each([
        ['&product=INVITATION_QR', 'WEDDING_INVITATION_QR'],
        ['&product=ALL', 'WEDDING_ALL_100'],
        ['&plan=WEDDING_ALL_200', 'WEDDING_ALL_200'],
        ['&plan=WEDDING_FEED_300', 'WEDDING_FEED_300'],
    ])('opens a link with %s on its plan', (search, code) => {
        expect(open(`&type=wedding${search}`).result.current.selectedCode).toBe(code);
    });

    it('takes the full package for a mix that costs more, in the review too', () => {
        plansEnabled.data = repriced('WEDDING_INVITATION_QR_BOOK', [[6, 15000]]);
        const { result } = open('&type=wedding&product=INVITATION_QR_BOOK');
        expect(result.current).toMatchObject({
            selectedCode: 'WEDDING_ALL_100',
            selectedPlan: { code: 'WEDDING_ALL_100' },
            selectedOption: { months: 6 },
        });
    });

    it('buys what is ticked as it is where every price comes from a price table', () => {
        plansEnabled.data = COMBINATION_PLANS.map((plan) =>
            plan.code === 'WEDDING_INVITATION_QR_BOOK' ? { ...plan, initialOptions: eventPlanOptions(plan.code, [[12, 15000]]) } : plan,
        );
        const { result } = open('&type=wedding&product=INVITATION_QR_BOOK');
        expect(result.current).toMatchObject({ selectedCode: 'WEDDING_INVITATION_QR_BOOK', selectedPlan: { code: 'WEDDING_INVITATION_QR_BOOK' } });
    });

    it('keeps every length of a plan the invitation is not sold as long as', () => {
        plansEnabled.data = repriced('WEDDING_INVITATION_QR', [
            [3, 9000],
            [12, 11900],
        ]);
        const { result } = open('&type=wedding&product=INVITATION_QR');
        expect(result.current).toMatchObject({ selectedCode: 'WEDDING_INVITATION_QR', selectedOption: { months: 3 } });
        const asked = open('&type=wedding&plan=WEDDING_INVITATION_QR&option=WEDDING_INVITATION_QR-12').result.current;
        expect(asked).toMatchObject({ selectedCode: 'WEDDING_INVITATION_QR', selectedOption: { months: 12 } });
        expect(asked.durationPicks.WEDDING_INVITATION_QR).toBe('WEDDING_INVITATION_QR-12');
    });

    it('leaves the old page as it was', () => {
        plansEnabled.data = repriced('WEDDING_INVITATION_QR_BOOK', [[6, 15000]]);
        params.current = new URLSearchParams('type=wedding&product=INVITATION_QR_BOOK');
        auth.current = { isAuthenticated: true, isBootstrapping: false, user: { emailVerified: true, role: 'USER' } };
        const { result } = renderHook(() => useCreateEventFormController({ mode: 'legacy' }), { wrapper });
        expect(result.current.selectedCode).toBe('WEDDING_INVITATION_QR_BOOK');
    });

    describe('publishing a design', () => {
        const design = (...extras: PricedExtraId[]) => open('&step=plan', { extras }).result.current;

        it.each<[PricedExtraId[], string]>([
            [[], 'WEDDING_INVITATION'],
            [['qr'], 'WEDDING_INVITATION_QR'],
            [['qr', 'wishbook'], 'WEDDING_INVITATION_QR_BOOK'],
            [['wishbook', 'socialFeed'], 'WEDDING_ALL_100'],
        ])('opens on the plan of what was picked, for 12 months: %j', (extras, code) => {
            expect(design(...extras)).toMatchObject({ selectedCode: code, selectedOption: { months: 12 } });
        });

        it('knows every plan on sale, for the price of each product alone', () => {
            expect(design('qr').trial?.plansOnSale.map(({ code }) => code)).toContain('WEDDING_QR');
            expect(design('qr').eventPlans.map(({ code }) => code)).not.toContain('WEDDING_QR');
        });

        it('opens on the cheapest that fits where the invitation alone is not sold', () => {
            plansEnabled.data = YEAR_AND_HALF.filter((plan) => plan.product !== 'INVITATION');
            expect(design('qr').selectedCode).toBe('WEDDING_INVITATION_BOOK');
        });

        it('keeps what was unticked there, until the design has other picks', () => {
            const first = open('&step=plan', { extras: ['qr'] });
            act(() => first.result.current.onSelectPlan('WEDDING_INVITATION'));
            first.unmount();
            expect(design('qr').selectedCode).toBe('WEDDING_INVITATION');
            expect(design('qr', 'wishbook').selectedCode).toBe('WEDDING_INVITATION_QR_BOOK');
        });

        it('counts what is saved again when a campaign starts', () => {
            vi.useFakeTimers();
            try {
                const starts = new Date(Date.now() + 60_000).toISOString();
                const ends = new Date(Date.now() + 86_400_000).toISOString();
                plansEnabled.data = YEAR_AND_HALF.map((plan) =>
                    plan.code === 'WEDDING_ALL_100'
                        ? { ...plan, campaignDiscountPercent: 10, campaignDiscountStartsAt: starts, campaignDiscountEndsAt: ends }
                        : plan,
                );
                const { result } = open('&step=plan', { extras: ['socialFeed'] });
                expect(result.current.trial?.saving?.amountMinor).toBe(2500);
                act(() => vi.advanceTimersByTime(61_000));
                expect(result.current.trial?.saving?.amountMinor).toBe(3890);
            } finally {
                vi.useRealTimers();
            }
        });

        it('stays on the plan of the event it became', () => {
            const published = {
                event: { id: 'e1', eventType: 'WEDDING', title: 'A', schedule: {}, location: {}, sessions: [] },
                billing: { planTierCode: 'WEDDING_INVITATION_QR', coverageOptionId: 'WEDDING_INVITATION_QR-6' },
            } as unknown as CreateEventTrial['published'];
            const { result } = open('&step=plan', { extras: ['socialFeed'], published });
            expect(result.current.eventPlans).toHaveLength(1);
            expect(result.current).toMatchObject({ selectedCode: 'WEDDING_INVITATION_QR', selectedOption: { months: 6 }, trial: { isLocked: true } });
        });
    });
});

describe('the Save my date theme in the wizard (KAN-345)', () => {
    function smdPlan(code: string, moduleKeys: string[]) {
        const id = `${code}-6`;
        const option = { id, kind: 'INITIAL', months: 6, priceAmountMinor: 4_900, promoPriceAmountMinor: null, sortOrder: 0, active: true };
        return {
            code,
            name: code,
            product: null,
            moduleKeys,
            requirements: planRequirementsOf(moduleKeys),
            coverageOptions: [option],
            initialOptions: [option],
        };
    }

    function openOverview(planCode: string, moduleKeys: string[], startAt = IN_A_MONTH, gift = savedDraft.gift, consentSatisfied = true) {
        plansEnabled.data = [smdPlan(planCode, moduleKeys)];
        auth.current = { isAuthenticated: true, isBootstrapping: false, user: { emailVerified: true, role: 'USER' } };
        checkout.consentSatisfied = consentSatisfied;
        writeCreateEventWizardDraft({
            ...savedDraft,
            gift,
            step: 'overview',
            eventType: 'WEDDING',
            planCode,
            title: 'Our wedding',
            startAt,
            locationAddress: 'Athens',
        });
        window.history.replaceState(null, '', '/?create=1&run=r1&step=overview');
        params.current = new URLSearchParams('create=1&run=r1&step=overview');
        return renderHook(() => useCreateEventFormController({ mode: 'wizard' }), { wrapper });
    }

    const submitEvent = () => ({ preventDefault: () => {} }) as React.SubmitEvent<HTMLFormElement>;

    it('shows the theme step with the first theme picked', () => {
        const { result } = openOverview('SMD', ['save_my_date']);
        expect(result.current.steps).toContain('theme');
        expect(result.current.saveMyDateThemes.uses).toBe(true);
        expect(result.current.saveMyDateThemes.pickedSlug).toBe('gamos-001');
    });

    // A run saved before the plan asked for a date has none.
    it('sends a saved run without a date back to the details step', () => {
        openOverview('SMD', ['save_my_date'], '');
        expect(window.location.search).toContain('step=details');
    });

    // Production sells the event's invitation while the standalone Save my date stays hidden there.
    it('shows the theme step on production, where the standalone Save my date is hidden', () => {
        vi.stubEnv('VERCEL_ENV', 'production');
        vi.stubEnv('NEXT_PUBLIC_VERCEL_ENV', 'production');
        vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production');
        expect(showsSaveMyDate()).toBe(false);

        const { result } = openOverview('SMD', ['save_my_date']);

        expect(result.current.steps).toContain('theme');
        expect(result.current.saveMyDateThemes.pickedSlug).toBe('gamos-001');
    });

    it('saves the theme to the new draft before checkout, with no wall preset', async () => {
        const { result } = openOverview('SMD', ['save_my_date']);

        await act(async () => result.current.handleSubmit(submitEvent()));

        expect(checkout.create).toHaveBeenCalledTimes(1);
        expect(checkout.create.mock.calls[0][0].themePresetId).toBeUndefined();
        expect(smd.calls).toEqual([
            expect.objectContaining({ slug: 'gamos-001', moduleKeys: ['save_my_date'], event: expect.objectContaining({ id: 'e1' }) }),
        ]);
        expect(vi.mocked(saveDraftFeedTheme).mock.invocationCallOrder[0]).toBeLessThan(checkout.post.mock.invocationCallOrder[0]);
        expect(checkout.navigateToCheckout).toHaveBeenCalledWith('e1', expect.anything());
        expect(pending.remembered).toEqual([]);
    });

    describe('designing first', () => {
        it('opens the invitation on its theme, with nothing bought and no consent asked', async () => {
            const { result } = openOverview('SMD', ['save_my_date']);
            checkout.consentSatisfied = false;
            expect(result.current.canDesignFirst).toBe(true);

            await act(async () => result.current.designFirst());

            expect(checkout.create).toHaveBeenCalledTimes(1);
            expect(smd.calls).toEqual([expect.objectContaining({ slug: 'gamos-001' })]);
            expect(checkout.post).not.toHaveBeenCalled();
            expect(checkout.navigateToCheckout).not.toHaveBeenCalled();
            expect(router.push).toHaveBeenCalledWith('/events/e1/feed');
        });

        it('ends the run: the next wizard starts fresh, and Back opens the invitation', async () => {
            const { result } = openOverview('SMD', ['save_my_date']);
            await act(async () => result.current.designFirst());
            expect(readCreateEventWizardDraft()).toBeNull();
            expect(readCreateEventCheckout('r1')).toEqual({ eventId: 'e1', returned: false, designed: true });
        });

        // A reload while the theme is still being saved must not create a second event.
        it('knows its event as soon as it is created, theme and all', async () => {
            window.sessionStorage.clear();
            let finish = () => {};
            vi.mocked(saveDraftFeedTheme).mockImplementationOnce(
                () => new Promise((resolve) => (finish = () => resolve({ status: 'saved' } as never))),
            );
            const { result } = openOverview('SMD', ['save_my_date']);
            let done: Promise<void> = Promise.resolve();
            await act(async () => {
                done = result.current.designFirst();
            });
            expect(readCreateEventCheckout('r1')).toEqual({ eventId: 'e1', returned: false, designed: true });
            expect(pending.remembered).toEqual([['e1', 'gamos-001']]);
            expect(result.current.isSubmitPending).toBe(true);

            await act(async () => {
                finish();
                await done;
            });
            expect(pending.remembered).toEqual([]);
        });

        it('keeps no withdrawn theme for later', async () => {
            smd.result = { status: 'withdrawn', error: new ApiError(409, { errorCode: ERROR_CODES.THEME_PRESET_NOT_SELECTABLE }) };
            const { result } = openOverview('SMD', ['save_my_date']);
            await act(async () => result.current.designFirst());
            expect(window.location.search).toContain('step=theme');
            expect(pending.remembered).toEqual([]);
        });

        it('stays pending until the invitation opens, so a second tap does nothing', async () => {
            const { result } = openOverview('SMD', ['save_my_date']);
            await act(async () => result.current.designFirst());
            expect(result.current.isSubmitPending).toBe(true);
        });

        it('stays on the review when the event could not be created', async () => {
            checkout.create.mockRejectedValue(new ApiError(409, { errorCode: 5116 }));
            const { result } = openOverview('SMD', ['save_my_date']);
            await act(async () => result.current.designFirst());
            expect(result.current.error).toBe('error');
            expect(router.push).not.toHaveBeenCalled();
            expect(result.current.isSubmitPending).toBe(false);
        });

        it('is offered only for a product with the invitation', () => {
            expect(openOverview('SMD', ['save_my_date', 'posts']).result.current.canDesignFirst).toBe(true);
            expect(openOverview('FEED', ['posts', 'gallery']).result.current.canDesignFirst).toBe(false);
        });

        it('is not offered on an older server, which would send the host to manage', () => {
            const { result, rerender } = openOverview('SMD', ['save_my_date', 'posts']);
            plansEnabled.data = [{ ...smdPlan('SMD', ['save_my_date', 'posts']), product: undefined }];
            rerender();
            expect(result.current.canDesignFirst).toBe(false);
        });

        it('is never offered for a gift', async () => {
            const { result } = openOverview('SMD', ['save_my_date'], IN_A_MONTH, {
                isGift: true,
                details: { recipientLabel: 'Maria', giverDisplayName: 'Nikos', recipientEmail: '' },
            });
            expect(result.current.gift.isGift).toBe(true);
            expect(result.current.canDesignFirst).toBe(false);
            await act(async () => result.current.designFirst());
            expect(checkout.create).not.toHaveBeenCalled();
        });

        it('still asks for consent before paying', async () => {
            const { result } = openOverview('SMD', ['save_my_date'], IN_A_MONTH, savedDraft.gift, false);
            await act(async () => result.current.handleSubmit(submitEvent()));
            expect(checkout.create).not.toHaveBeenCalled();
        });
    });

    it('still checks out when the save fails, remembering the theme for the feed', async () => {
        smd.result = { status: 'failed', error: new Error('offline') };
        const { result } = openOverview('SMD', ['save_my_date']);

        await act(async () => result.current.handleSubmit(submitEvent()));

        expect(checkout.navigateToCheckout).toHaveBeenCalledWith('e1', expect.anything());
        expect(pending.remembered).toEqual([['e1', 'gamos-001']]);
    });

    it('sends the host back to the theme step when the theme was withdrawn', async () => {
        smd.result = {
            status: 'withdrawn',
            error: new ApiError(409, { errorCode: ERROR_CODES.THEME_PRESET_NOT_SELECTABLE, title: 'x', status: 409 }),
        };
        const { result } = openOverview('SMD', ['save_my_date']);

        await act(async () => result.current.handleSubmit(submitEvent()));

        expect(checkout.post).not.toHaveBeenCalled();
        expect(window.location.search).toContain('step=theme');
        expect(result.current.error).toBe('error');
        expect(result.current.isSubmitPending).toBe(false);
        expect(pending.remembered).toEqual([]);
    });

    it('reuses the draft on the next try, saving the theme again', async () => {
        checkout.post.mockRejectedValueOnce(new Error('declined'));
        const { result } = openOverview('SMD', ['save_my_date']);

        await act(async () => result.current.handleSubmit(submitEvent()));
        await act(async () => result.current.handleSubmit(submitEvent()));

        expect(checkout.create).toHaveBeenCalledTimes(1);
        expect(smd.calls).toHaveLength(2);
        expect(smd.calls[1]).toEqual(expect.objectContaining({ slug: 'gamos-001', event: expect.objectContaining({ id: 'e1' }) }));
        expect(checkout.navigateToCheckout).toHaveBeenCalledWith('e1', expect.anything());
    });

    it('forgets a theme an earlier try could not save once a later one saves, so the feed never goes back to it', async () => {
        smd.result = { status: 'failed', error: new Error('offline') };
        checkout.post.mockRejectedValueOnce(new Error('declined'));
        const { result } = openOverview('SMD', ['save_my_date']);

        await act(async () => result.current.handleSubmit(submitEvent()));
        expect(pending.remembered).toEqual([['e1', 'gamos-001']]);

        smd.result = { status: 'saved' };
        await act(async () => result.current.handleSubmit(submitEvent()));
        expect(pending.remembered).toEqual([]);
    });

    it('leaves a plan without Save my date as it was', async () => {
        const { result } = openOverview('QR', ['gallery']);
        expect(result.current.saveMyDateThemes.uses).toBe(false);

        await act(async () => result.current.handleSubmit(submitEvent()));

        // The date and place are sent on every product.
        expect(checkout.create.mock.calls[0][0]).toMatchObject({ planTierCode: 'QR', locationName: 'Church', locationAddress: 'Athens' });
        expect(checkout.create.mock.calls[0][0].startAt).toBeTruthy();
        expect(saveDraftFeedTheme).not.toHaveBeenCalled();
        expect(checkout.navigateToCheckout).toHaveBeenCalledWith('e1', expect.anything());
    });
});
