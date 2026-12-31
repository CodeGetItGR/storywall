import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { storyEvent, storyHostMember, storyModules } from '@/.storybook/fixtures';
import { useInvitationSetup } from '@/hooks/useInvitationSetup';
import { rolePromptStorageKey } from '@/lib/memberRoles';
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
    member: storyHostMember,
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
        ['an event type without it', { event: storyEvent({ ...NEW, eventType: 'SOMETHING_NEW' as never }) }],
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

    it("keeps the feed's other questions for the next visit, from before it opens until after it closes", () => {
        const { result, rerender } = setup({ editMode: { ...READY, settled: false, canEdit: false } });
        expect(result.current).toMatchObject({ open: false, quiet: true });
        rerender(input());
        expect(result.current).toMatchObject({ open: true, quiet: true });
        act(() => result.current.close());
        rerender(input({ event: storyEvent({ ...NEW, brandingSettings: { invitationSetup: 'closed' } }) }));
        expect(result.current).toMatchObject({ open: false, quiet: true });
    });

    it.each([
        ['an event already set up', { event: storyEvent({ ...NEW, brandingSettings: { invitationSetup: 'done' } }) }],
        ['someone who may not edit', { editMode: { ...READY, canEdit: false } }],
    ])('leaves them alone for %s', (_name, over) => {
        expect(setup(over).result.current.quiet).toBe(false);
    });

    const asked = () => localStorage.getItem(rolePromptStorageKey(storyHostMember.id));
    const WITH_ROLES = { ...NEW, modules: storyModules(['save_my_date', 'member_roles']) };

    it("counts as this device's role question, as it asks for the role itself", () => {
        setup({ event: storyEvent(WITH_ROLES) });
        expect(asked()).toBe('1');
    });

    it('counts from the moment its link is read', () => {
        mocks.search = 'setup=1';
        setup({ event: storyEvent({ ...WITH_ROLES, createdAt: '2026-01-01T00:00:00Z' }) });
        expect(asked()).toBe('1');
    });

    it("doesn't count on an event without roles, or for a guest's link", () => {
        setup({ event: storyEvent({ ...NEW, modules: storyModules(['save_my_date']) }) });
        mocks.search = 'setup=1';
        setup({ event: storyEvent(WITH_ROLES), editMode: { ...READY, canEdit: false } });
        expect(asked()).toBeNull();
    });

    it("drops a guest's link without opening", () => {
        mocks.search = 'setup=1';
        const { result, rerender } = setup({ editMode: { ...READY, canEdit: false } });
        rerender(input({ editMode: { ...READY, canEdit: false } }));
        expect(mocks.search).toBe('');
        expect(result.current.open).toBe(false);
    });
});
