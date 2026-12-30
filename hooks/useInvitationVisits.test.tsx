import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useInvitationVisits } from '@/hooks/useInvitationVisits';

const state = vi.hoisted(() => ({ event: null as unknown, isHost: true, get: vi.fn() }));
vi.mock('@/providers/EventProvider', () => ({ useActiveEvent: () => state.event, useIsHost: () => state.isHost }));
vi.mock('@/lib/api/client', () => ({ api: { get: state.get } }));

const invitation = { moduleKey: 'save_my_date', isEnabled: true, isAvailable: true };
const event = (overrides: object = {}) => ({ id: 'e1', status: 'ACTIVE', modules: [invitation], ...overrides });

function visits() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    return renderHook(() => useInvitationVisits('e1'), { wrapper }).result;
}

describe('useInvitationVisits', () => {
    afterEach(() => {
        state.get.mockReset();
        state.isHost = true;
    });

    it('gives a host the total', async () => {
        state.event = event();
        state.get.mockResolvedValue({ visits: 24 });
        const result = visits();
        await waitFor(() => expect(result.current).toBe(24));
        expect(state.get).toHaveBeenCalledWith('/api/events/e1/invitation-visits');
    });

    it('gives nothing when the server has no such number yet', async () => {
        state.event = event();
        state.get.mockRejectedValue(new Error('404'));
        const result = visits();
        await waitFor(() => expect(state.get).toHaveBeenCalled());
        expect(result.current).toBeNull();
    });

    it.each([
        ['a guest', event(), false],
        ['an unpaid event', event({ status: 'DRAFT' }), true],
        ['an event without the invitation', event({ modules: [] }), true],
    ])('asks for nothing for %s', (_, given, isHost) => {
        state.event = given;
        state.isHost = isHost;
        expect(visits().current).toBeNull();
        expect(state.get).not.toHaveBeenCalled();
    });
});
