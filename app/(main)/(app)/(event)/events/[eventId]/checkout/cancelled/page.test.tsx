import { cleanup, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { readPendingCheckout, rememberPendingCheckout } from '@/lib/billing';
import { draftInvitationReturnPath } from '@/lib/draftInvitation';

import CheckoutCancelledPage from './page';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useParams: () => ({ eventId: 'e-1' }), useRouter: () => router }));

afterEach(() => {
    cleanup();
    router.replace.mockReset();
    window.sessionStorage.clear();
});

describe('CheckoutCancelledPage', () => {
    it('brings the host of an unpaid invitation back to it', () => {
        rememberPendingCheckout('e-1', 'o-1', null, draftInvitationReturnPath('e-1'));
        render(<CheckoutCancelledPage />);
        expect(router.replace).toHaveBeenCalledWith('/events/e-1/feed?view=invitation');
        expect(readPendingCheckout('e-1')).toBeNull();
    });

    it('still goes back when its effect runs twice', () => {
        rememberPendingCheckout('e-1', 'o-1', null, draftInvitationReturnPath('e-1'));
        render(<CheckoutCancelledPage />, { wrapper: StrictMode });
        expect(router.replace).toHaveBeenLastCalledWith('/events/e-1/feed?view=invitation');
    });

    it.each([
        ['no way back was kept', null],
        ['the payment started elsewhere', '/save-my-date/editor/draft-1?publish=1'],
        ['the way back is another event', draftInvitationReturnPath('e-2')],
    ])('opens manage as before when %s', (_name, returnTo) => {
        rememberPendingCheckout('e-1', 'o-1', null, returnTo);
        render(<CheckoutCancelledPage />);
        expect(router.replace).toHaveBeenCalledWith('/events/e-1/manage?tab=overview&cancelled=true');
    });
});
