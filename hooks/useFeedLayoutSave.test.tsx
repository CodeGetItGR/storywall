import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useFeedLayoutSave } from '@/hooks/useFeedLayoutSave';
import type { FeedLayoutSaveRequestDto } from '@/lib/api/types';
import { readPendingFeedTheme, rememberPendingFeedTheme } from '@/lib/pendingFeedTheme';

const server = vi.hoisted(() => ({ put: vi.fn() }));
vi.mock('@/lib/api/client', () => ({ api: { put: server.put } }));

const request = { revision: 1, themeSlug: 'safari', document: {} } as unknown as FeedLayoutSaveRequestDto;

function setup() {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    return renderHook(() => useFeedLayoutSave('e-1'), { wrapper });
}

beforeEach(() => {
    window.localStorage.clear();
    server.put.mockReset();
    rememberPendingFeedTheme('e-1', 'rose');
});

describe('useFeedLayoutSave', () => {
    it("forgets the wizard's unsaved theme once the host saves a look of their own, so it never replaces it", async () => {
        server.put.mockResolvedValue({ revision: 2 });
        const { result } = setup();
        await act(() => result.current.mutateAsync(request));
        expect(readPendingFeedTheme('e-1')).toBeNull();
    });

    it("keeps it when the save fails", async () => {
        server.put.mockRejectedValue(new Error('boom'));
        const { result } = setup();
        await act(() => result.current.mutateAsync(request).catch(() => undefined));
        expect(readPendingFeedTheme('e-1')).toBe('rose');
    });
});
