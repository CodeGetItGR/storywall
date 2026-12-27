import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { eventKeys } from '@/hooks/useEvent';
import { useEventPageLoad } from '@/hooks/useEventPageLoad';
import { ApiError } from '@/lib/api/client';
import { routes } from '@/lib/routes';

const mocks = vi.hoisted(() => ({ get: vi.fn(), replace: vi.fn(), signedIn: true }));
const router = { replace: mocks.replace };

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: mocks.signedIn }) }));
vi.mock('@/hooks/useAppConfig', () => ({ usePresignedUrlRefreshMs: () => 60_000 }));
vi.mock('@/lib/api/client', async (original) => ({ ...(await original<typeof import('@/lib/api/client')>()), api: { get: mocks.get } }));

function load(shown?: { id: string }) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    // An event the viewer already has, old enough to be loaded again.
    if (shown) client.setQueryData(eventKeys.detail('e-1'), shown, { updatedAt: 1 });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    return renderHook(() => useEventPageLoad('e-1'), { wrapper }).result;
}

describe('useEventPageLoad', () => {
    afterEach(() => {
        cleanup();
        mocks.signedIn = true;
        vi.resetAllMocks();
    });

    it('hands over the event', async () => {
        mocks.get.mockResolvedValue({ id: 'e-1' });
        const result = load();
        expect(result.current.status).toBe('loading');
        await waitFor(() => expect(result.current).toMatchObject({ status: 'ready', event: { id: 'e-1' } }));
        expect(mocks.replace).not.toHaveBeenCalled();
    });

    it.each([400, 403, 404, 410])("opens the not-found page when the event isn't there for this viewer (%i)", async (status) => {
        mocks.get.mockRejectedValue(new ApiError(status, null));
        const result = load();
        await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith(routes.eventNotFound));
        expect(result.current.status).toBe('missing');
    });

    // The backend refuses a reader who loads too much in a minute (429): their event was "not found".
    it.each([
        ['too many requests', new ApiError(429, null, undefined, '20')],
        ['a busy server', new ApiError(503, null)],
        ['a session that ran out', new ApiError(401, null)],
        ['no connection', new TypeError('Failed to fetch')],
    ])('stays on the page after %s, and loads the event on another try', async (_, error) => {
        mocks.get.mockRejectedValueOnce(error).mockResolvedValue({ id: 'e-1' });
        const result = load();
        await waitFor(() => expect(result.current).toMatchObject({ status: 'failed', error }));
        expect(mocks.replace).not.toHaveBeenCalled();
        act(() => result.current.retry());
        await waitFor(() => expect(result.current.status).toBe('ready'));
    });

    it("keeps an event already on screen when a refresh is refused, unless it's gone", async () => {
        mocks.get.mockRejectedValue(new ApiError(403, null));
        const refused = load({ id: 'e-1' });
        await waitFor(() => expect(refused.current.error).toBeTruthy());
        expect(refused.current.status).toBe('ready');
        expect(mocks.replace).not.toHaveBeenCalled();

        mocks.get.mockRejectedValue(new ApiError(404, null));
        const gone = load({ id: 'e-1' });
        await waitFor(() => expect(gone.current.status).toBe('missing'));
        expect(mocks.replace).toHaveBeenCalledWith(routes.eventNotFound);
    });

    it('waits while nobody is signed in: the sign-in page is on its way', () => {
        mocks.signedIn = false;
        expect(load().current.status).toBe('loading');
        expect(mocks.replace).not.toHaveBeenCalled();
    });
});
