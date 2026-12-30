import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PlanRequestError } from '@/components/admin/plans/PlanRequestError';
import { ApiError } from '@/lib/api/client';
import messages from '@/messages/en.json';

// A module the app has no name of its own for yet.
const GUEST_GAMES = { id: 'm1', moduleKey: 'guest_games', name: 'Games night', description: null, isEnabled: true, sortOrder: 0 };
vi.mock('@/hooks/useAdmin', () => ({ useAdminPlatformModules: () => ({ data: [GUEST_GAMES] }) }));

function renderError(error: unknown) {
    return render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <PlanRequestError error={error} />
        </NextIntlClientProvider>,
    );
}

afterEach(cleanup);

describe('PlanRequestError', () => {
    it('lists every problem of a refused plan', () => {
        const none = { kind: null, months: null, minimumAmountMinor: null, currency: null };
        const problems = [
            { code: 'NEEDS_POSTS', moduleKeys: ['quiz_polls'], ...none },
            { code: 'NO_DURATION', moduleKeys: [], ...none },
        ];
        renderError(new ApiError(409, { errorCode: 5231, details: { problems } }));

        expect(screen.getByRole('alert')).toBeInTheDocument();
        expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
            "Guests can't use these without Posts: Quiz & Polls.",
            messages.AdminPage.plans.durations.empty,
        ]);
    });

    it("calls a module the app has no name for what the platform's list calls it", () => {
        const problem = { code: 'NEEDS_POSTS', moduleKeys: ['guest_games'], kind: null, months: null, minimumAmountMinor: null, currency: null };
        renderError(new ApiError(409, { errorCode: 5231, details: { problems: [problem] } }));
        expect(screen.getByRole('listitem')).toHaveTextContent("Guests can't use these without Posts: Games night.");
    });

    it('shows the usual message when the server gives no reasons', () => {
        renderError(new ApiError(404, { errorCode: 2001 }));
        expect(screen.getByRole('alert')).toHaveTextContent(messages.AdminPage.errors.notFound);
    });

    it("keeps the server's own words about a discount campaign", () => {
        renderError(new ApiError(409, { errorCode: 5207, detail: 'Spring sale makes this too cheap.' }));
        expect(screen.getByRole('alert')).toHaveTextContent('Spring sale makes this too cheap.');
    });

    it('shows nothing without an error', () => {
        const { container } = renderError(null);
        expect(container).toBeEmptyDOMElement();
    });
});
