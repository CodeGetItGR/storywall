import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useTrialPictureLinks } from '@/hooks/useTrialPictureLinks';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { createTrialCopy } from '@/lib/invitationTrial/workingCopy';
import { presignedUrlRefreshMs } from '@/lib/presignedUrls';

const mocks = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/api/client')>();
    return { ...actual, api: { ...actual.api, get: mocks.get, publicGet: async () => ({}) } };
});

const WINDOW_MS = presignedUrlRefreshMs(undefined);

function open(id: string | null) {
    const copy = createTrialCopy({
        id,
        owned: false,
        uploadsAccepted: false,
        revision: 1,
        content: { themeSlug: 'olive', document: defaultFeedLayout(), details: EMPTY_TRIAL_DETAILS },
        imageUrls: { bg: '/bg?old', mine: '/mine?old' },
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    renderHook(() => useTrialPictureLinks(copy), { wrapper });
    return { copy, client };
}

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
    vi.useRealTimers();
    mocks.get.mockReset();
});

describe('useTrialPictureLinks', () => {
    it("asks for a stored invitation's links once per signing window, and keeps what is typed", async () => {
        mocks.get.mockResolvedValue({
            imageUrls: { bg: '/bg?renewed' },
            coverUrl: '/cover?renewed',
            details: { ...EMPTY_TRIAL_DETAILS, coverImageId: 'cover' },
        });
        const { copy } = open('t-1');
        copy.change({ details: { ...EMPTY_TRIAL_DETAILS, title: 'Anna' } });
        await pass(WINDOW_MS / 2);
        expect(mocks.get).not.toHaveBeenCalled();
        await pass(WINDOW_MS / 2);
        expect(copy.store.getState().imageUrls).toEqual({ bg: '/bg?renewed', cover: '/cover?renewed', mine: '/mine?old' });
        expect(copy.store.getState().content.details.title).toBe('Anna');
    });

    it("asks for the theme's links while nothing is stored yet", async () => {
        mocks.get.mockResolvedValue({ assetUrls: { bg: '/bg?renewed' } });
        const { copy } = open(null);
        await pass(WINDOW_MS);
        expect(mocks.get).toHaveBeenCalledWith('/api/invitation-themes/olive');
        expect(copy.store.getState().imageUrls.bg).toBe('/bg?renewed');
    });

    it('keeps the links it has when the server does not answer', async () => {
        mocks.get.mockRejectedValue(new Error('offline'));
        const { copy } = open('t-1');
        await pass(WINDOW_MS);
        expect(copy.store.getState().imageUrls.bg).toBe('/bg?old');
    });
});
