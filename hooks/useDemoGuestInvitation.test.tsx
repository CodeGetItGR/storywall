import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useDemoGuestInvitation } from '@/hooks/useDemoGuestInvitation';
import { buildFixtureSnapshot } from '@/lib/demo/__fixtures__/demoSnapshot';
import { registerDemoEventRoute } from '@/lib/demo/demoRouting';
import { feedLayoutKeys } from '@/lib/feedLayout';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

const mocks = vi.hoisted(() => ({ replace: vi.fn(), event: null as unknown }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock('@/providers/EventProvider', () => ({ useActiveEvent: () => mocks.event }));

const { event } = buildFixtureSnapshot();
const layout = { themeSlug: null, revision: 1, document: { sections: [] }, design: null, imageUrls: {}, updatedAt: '2026-01-01T00:00:00Z' };

function render(enabled: boolean, saved: typeof layout | null) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    client.setQueryData(feedLayoutKeys.detail(event.id), saved);
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>
            <FeedEditorFlagProvider enabled={enabled}>{children}</FeedEditorFlagProvider>
        </QueryClientProvider>
    );
    return renderHook(useDemoGuestInvitation, { wrapper }).result;
}

beforeEach(() => {
    mocks.replace.mockReset();
    mocks.event = event;
    registerDemoEventRoute(event.id, 'wedding');
});

describe('useDemoGuestInvitation', () => {
    it("shows the demo's invitation, with its locks leading to the demo's invite page", () => {
        const page = render(true, layout).current;
        expect(page).toMatchObject({ inviteToken: null, demoJoinHref: '/demo/wedding/invite', feed: { event: { title: event.title } } });
        expect(mocks.replace).not.toHaveBeenCalled();
    });

    it.each([
        ['the demo has no invitation', false, layout],
        ['no layout is saved', true, null],
    ])('goes to the invite page when %s', (_, enabled, saved) => {
        expect(render(enabled, saved).current).toBeNull();
        expect(mocks.replace).toHaveBeenCalledWith('/demo/wedding/invite');
    });
});
