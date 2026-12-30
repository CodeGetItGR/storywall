import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useInvitationVisit } from '@/hooks/useInvitationVisit';

const state = vi.hoisted(() => ({ path: '/q/tok/feed', token: null as string | null }));
vi.mock('next/navigation', () => ({ usePathname: () => state.path }));
vi.mock('@/lib/auth/tokenStore', () => ({ getAccessToken: () => state.token }));

const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
const sent = () => fetchMock.mock.calls.map((call) => (call as unknown as [string, RequestInit])[1]);

describe('useInvitationVisit', () => {
    beforeEach(() => {
        state.path = '/q/tok/feed';
        state.token = null;
        vi.stubGlobal('fetch', fetchMock);
    });
    afterEach(() => {
        fetchMock.mockClear();
        vi.unstubAllGlobals();
    });

    it("counts a signed-out guest once, by the link's token and with no sign-in", () => {
        const { rerender } = renderHook(() => useInvitationVisit({ token: 'tok' }));
        rerender();

        expect(sent()).toHaveLength(1);
        expect(sent()[0].body).toBe('{"token":"tok"}');
        expect(sent()[0].headers).not.toHaveProperty('Authorization');
    });

    it('sends the sign-in when there is one, so the server can leave a host out', () => {
        state.token = 'abc';
        renderHook(() => useInvitationVisit({ eventId: 'e1' }));

        expect(sent()[0].body).toBe('{"eventId":"e1"}');
        expect(sent()[0].headers).toMatchObject({ Authorization: 'Bearer abc' });
    });

    it('waits until there is something to count', () => {
        const { rerender } = renderHook(({ seen }: { seen: { eventId: string } | null }) => useInvitationVisit(seen), {
            initialProps: { seen: null as { eventId: string } | null },
        });
        expect(fetchMock).not.toHaveBeenCalled();

        rerender({ seen: { eventId: 'e1' } });
        expect(sent()).toHaveLength(1);
    });

    it('never counts the demo', () => {
        state.path = '/demo/wedding/feed';
        renderHook(() => useInvitationVisit({ eventId: 'e1' }));
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('keeps a failure to itself', () => {
        fetchMock.mockReturnValueOnce(Promise.reject(new Error('offline')));
        expect(() => renderHook(() => useInvitationVisit({ token: 'tok' }))).not.toThrow();
    });
});
