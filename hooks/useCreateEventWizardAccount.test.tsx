import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCreateEventWizardAccount } from '@/hooks/useCreateEventWizardAccount';
import { routes } from '@/lib/routes';

const auth = vi.hoisted(() => ({
    current: { isBootstrapping: false, isRefreshingSession: false, user: null as null | { emailVerified: boolean | null; role: string } },
}));
const router = vi.hoisted(() => ({ replace: vi.fn() }));
const view = vi.hoisted(() => ({ current: { view: 'choose', open: vi.fn(), show: vi.fn(), back: vi.fn() } }));
const form = vi.hoisted(() => ({
    current: { step: 'account', goToStep: vi.fn(), selectedPlan: { code: 'INV_QR' }, selectedOption: { id: 'INV_QR-6' }, checkoutCode: 'SAVE 10' },
}));
const trial = vi.hoisted(() => ({ current: null as null | { id?: string; owned: boolean; flush: ReturnType<typeof vi.fn>; claim: ReturnType<typeof vi.fn> } }));
const localeCookieChanged = vi.hoisted(() => vi.fn(() => false));
const useFlowEvent = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => auth.current }));
vi.mock('@/hooks/useCreateEventWizardAccountView', () => ({ useCreateEventWizardAccountView: () => view.current }));
vi.mock('@/providers/createEvent/CreateEventFormContext', () => ({ useCreateEventForm: () => form.current }));
vi.mock('@/providers/createEvent/CreateEventTrialContext', () => ({ useCreateEventTrialContext: () => trial.current }));
vi.mock('@/hooks/useNavigateAfterSignIn', () => ({ localeCookieChanged }));
vi.mock('@/hooks/useFlowEvent', () => ({ useFlowEvent }));

beforeEach(() => {
    auth.current = { isBootstrapping: false, isRefreshingSession: false, user: null };
    view.current = { view: 'choose', open: vi.fn(), show: vi.fn(), back: vi.fn() };
    trial.current = null;
});
afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('useCreateEventWizardAccount', () => {
    it.each([
        ['signin', 'login'],
        ['signup', 'register'],
    ])('counts the %s screen as the create funnel %s page', (screenView, page) => {
        view.current.view = screenView;
        renderHook(() => useCreateEventWizardAccount());
        expect(useFlowEvent).toHaveBeenLastCalledWith({ name: 'Auth Page', page, from: 'create' });
    });

    it('sends no auth page event for the choose screen', () => {
        renderHook(() => useCreateEventWizardAccount());
        expect(useFlowEvent).toHaveBeenLastCalledWith(null);
    });

    it('waits on the choose screen while signed out', () => {
        renderHook(() => useCreateEventWizardAccount());
        expect(form.current.goToStep).not.toHaveBeenCalled();
        expect(view.current.show).not.toHaveBeenCalled();
    });

    it('goes to review once the account is verified', () => {
        auth.current.user = { emailVerified: true, role: 'USER' };
        renderHook(() => useCreateEventWizardAccount());
        expect(form.current.goToStep).toHaveBeenCalledWith('overview');
    });

    it('opens the code screen for an unverified account', () => {
        auth.current.user = { emailVerified: false, role: 'USER' };
        renderHook(() => useCreateEventWizardAccount());
        expect(view.current.show).toHaveBeenCalledWith('code');
    });

    it('leaves the change email screen alone', () => {
        auth.current.user = { emailVerified: false, role: 'USER' };
        view.current.view = 'email';
        renderHook(() => useCreateEventWizardAccount());
        expect(view.current.show).not.toHaveBeenCalled();
    });

    // Changing the URL while the router re-renders after the sign-in leaves Next's router on the old
    // URL for good: the screen would stay on the sign-up form.
    it('waits for the refresh after a sign-in before leaving the sign-up screen', () => {
        auth.current = { isBootstrapping: false, isRefreshingSession: true, user: { emailVerified: false, role: 'USER' } };
        const { rerender } = renderHook(() => useCreateEventWizardAccount());
        expect(view.current.show).not.toHaveBeenCalled();

        auth.current = { ...auth.current, isRefreshingSession: false };
        rerender();
        expect(view.current.show).toHaveBeenCalledWith('code');
    });

    it('waits for the refresh after a sign-in before going to review', () => {
        auth.current = { isBootstrapping: false, isRefreshingSession: true, user: { emailVerified: true, role: 'USER' } };
        const { rerender } = renderHook(() => useCreateEventWizardAccount());
        expect(form.current.goToStep).not.toHaveBeenCalled();

        auth.current = { ...auth.current, isRefreshingSession: false };
        rerender();
        expect(form.current.goToStep).toHaveBeenCalledWith('overview');
    });

    it('sends an admin to the console', () => {
        auth.current.user = { emailVerified: true, role: 'ADMIN' };
        renderHook(() => useCreateEventWizardAccount());
        expect(router.replace).toHaveBeenCalledWith(routes.admin);
    });

    describe('publishing a design', () => {
        const verified = { emailVerified: true, role: 'USER' };

        it('goes to review only once the design is on the account, and tries again when asked', async () => {
            auth.current.user = verified;
            trial.current = { owned: false, flush: vi.fn(), claim: vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true) };
            const { result, rerender } = renderHook(() => useCreateEventWizardAccount());
            await waitFor(() => expect(result.current.claiming?.failed).toBe(true));
            expect(trial.current.claim).toHaveBeenCalledTimes(1);
            expect(form.current.goToStep).not.toHaveBeenCalled();

            await act(async () => result.current.claiming!.retry());
            expect(trial.current.claim).toHaveBeenCalledTimes(2);
            trial.current = { ...trial.current, owned: true };
            rerender();
            expect(result.current.claiming).toBeNull();
            expect(form.current.goToStep).toHaveBeenCalledWith('overview');
        });

        it.each([
            ['saved and moved', true, true, 1],
            ['not saved', false, true, 0],
            ['not moved', true, false, 0],
        ])("looks at the account's language after the design is saved, then moved: %s", async (_, saved, claimed, looked) => {
            const order: string[] = [];
            trial.current = {
                owned: false,
                flush: vi.fn(async () => (order.push('flush'), saved)),
                claim: vi.fn(async () => (order.push('claim'), claimed)),
            };
            const { result } = renderHook(() => useCreateEventWizardAccount());
            await act(async () => result.current.onSignedIn());
            expect(order).toEqual(['flush', 'claim']);
            expect(localeCookieChanged).toHaveBeenCalledTimes(looked);
        });

        it('keeps the plan, duration and code in the address of the reload when the browser stores nothing', async () => {
            const location = { href: 'http://localhost/try/t-1?create=1&step=account', reload: vi.fn(), replace: vi.fn() };
            vi.stubGlobal('location', location);
            localeCookieChanged.mockReturnValueOnce(true).mockReturnValueOnce(true);
            trial.current = { id: 't-1', owned: false, flush: vi.fn(async () => true), claim: vi.fn(async () => true) };
            const { result } = renderHook(() => useCreateEventWizardAccount());
            await act(async () => result.current.onSignedIn());
            expect(location.replace).toHaveBeenCalledWith('/try/t-1?create=1&step=account&plan=INV_QR&option=INV_QR-6&code=SAVE+10');
            expect(location.reload).not.toHaveBeenCalled();

            window.localStorage.setItem('storywall.createEventWizard.t-1', JSON.stringify({ version: 1, savedAt: Date.now() }));
            await act(async () => result.current.onSignedIn());
            expect(location.reload).toHaveBeenCalledOnce();
            window.localStorage.clear();
            vi.unstubAllGlobals();
        });
    });
});
