import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { storyEvent } from '@/.storybook/fixtures';
import { useInvitationSetup } from '@/hooks/useInvitationSetup';
import { rememberPendingFeedTheme } from '@/lib/pendingFeedTheme';

const mocks = vi.hoisted(() => ({ search: '', themeSlug: null as string | null, select: vi.fn() }));

vi.mock('next/navigation', () => ({
    usePathname: () => '/events/evt-story/feed',
    useSearchParams: () => new URLSearchParams(mocks.search),
}));
vi.mock('@/lib/overlayHistory', () => ({
    replacePageUrl: (url: string) => {
        mocks.search = new URL(url, 'http://local').search.slice(1);
    },
}));
vi.mock('@/hooks/useFeedLayout', () => ({ useFeedLayout: () => ({ themeSlug: mocks.themeSlug }) }));

const NEW = { createdAt: '2099-01-01T00:00:00Z', eventType: 'WEDDING' } as const;
const READY = { settled: true, canEdit: true, editing: false };

type Input = Parameters<typeof useInvitationSetup>[0];
const input = (over: Partial<Input> = {}): Input => ({
    event: storyEvent(NEW),
    editMode: READY,
    feedMode: { available: true, mode: 'invitation', select: mocks.select },
    themeFailed: false,
    ...over,
});
const setup = (over?: Partial<Input>) => renderHook((props: Input) => useInvitationSetup(props), { initialProps: input(over) });

beforeEach(() => {
    localStorage.clear();
    mocks.search = '';
    mocks.themeSlug = null;
    mocks.select.mockReset();
});

describe('useInvitationSetup', () => {
    it('opens by itself on a new wedding, and stays closed once closed', () => {
        const { result, rerender } = setup();
        expect(result.current.open).toBe(true);
        act(() => result.current.close());
        rerender(input());
        expect(result.current.open).toBe(false);
    });

    it('waits until the host may edit', () => {
        const { result, rerender } = setup({ editMode: { ...READY, settled: false, canEdit: false } });
        expect(result.current.open).toBe(false);
        rerender(input());
        expect(result.current.open).toBe(true);
    });

    it.each([
        ['a guest', { editMode: { ...READY, canEdit: false } }],
        ['an event type without it', { event: storyEvent({ ...NEW, eventType: 'PRIVATE_PARTY' }) }],
        ['an older wedding', { event: storyEvent({ ...NEW, createdAt: '2026-01-01T00:00:00Z' }) }],
        ['one already closed', { event: storyEvent({ ...NEW, brandingSettings: { invitationSetup: 'closed' } }) }],
    ])('stays closed for %s', (_name, over) => {
        expect(setup(over).result.current.open).toBe(false);
    });

    it('lets the theme that could not be saved be tried again first', () => {
        rememberPendingFeedTheme('evt-story', 'gamos-001');
        const { result, rerender } = setup();
        expect(result.current.open).toBe(false);
        mocks.themeSlug = 'gamos-001';
        rerender(input());
        expect(result.current.open).toBe(true);
    });

    it('opens once that theme has failed for good', () => {
        rememberPendingFeedTheme('evt-story', 'gamos-001');
        const { result, rerender } = setup();
        rerender(input({ themeFailed: true }));
        expect(result.current.open).toBe(true);
    });

    it('opens from the link on any wedding, drops it from the address and shows the Invitation', () => {
        mocks.search = 'setup=1';
        const { result, rerender } = setup({
            event: storyEvent({ ...NEW, brandingSettings: { invitationSetup: 'done' } }),
            feedMode: { available: true, mode: 'feed', select: mocks.select },
        });
        rerender(input({ event: storyEvent({ ...NEW, brandingSettings: { invitationSetup: 'done' } }), feedMode: { available: true, mode: 'feed', select: mocks.select } }));
        expect(mocks.search).toBe('');
        expect(result.current.open).toBe(true);
        expect(mocks.select).toHaveBeenCalledWith('invitation');
    });

    it("drops a guest's link without opening", () => {
        mocks.search = 'setup=1';
        const { result, rerender } = setup({ editMode: { ...READY, canEdit: false } });
        rerender(input({ editMode: { ...READY, canEdit: false } }));
        expect(mocks.search).toBe('');
        expect(result.current.open).toBe(false);
    });
});
