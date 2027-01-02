import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { usePublicFeed } from '@/hooks/usePublicFeed';
import { presignedUrlRefreshMs } from '@/lib/presignedUrls';

const publicGet = vi.fn();
vi.mock('@/lib/api/client', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/api/client')>()),
    api: { publicGet: (...args: unknown[]) => publicGet(...args) },
}));

afterEach(() => vi.useRealTimers());

describe('usePublicFeed', () => {
    it('renews its picture links before they expire', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        let reads = 0;
        publicGet.mockImplementation(async (path: string) => (path.includes('config') ? {} : { read: ++reads }));
        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
        const { result } = renderHook(() => usePublicFeed('token'), { wrapper });
        await waitFor(() => expect(result.current.data).toEqual({ read: 1 }));
        await act(() => vi.advanceTimersByTimeAsync(presignedUrlRefreshMs(undefined)));
        expect(result.current.data).toEqual({ read: 2 });
    });
});
