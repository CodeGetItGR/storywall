import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useFeedEditSession } from '@/hooks/useFeedEditSession';
import { ApiError } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { EventDetailResponseDto, EventThemeDto, FeedLayoutDto } from '@/lib/api/types';
import { testEventWriter } from '@/lib/eventWriter.testUtils';
import { setFeedBlockVisible } from '@/lib/feedEditing';
import type { FeedEditSource } from '@/lib/feedEditSource';
import { defaultFeedLayout, feedLayoutKeys, WALL_THEME_ID } from '@/lib/feedLayout';
import { hasThemeDesign } from '@/lib/feedThemeLook';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { SaveStatus } from '@/lib/invitation/draftAutosave';
import type { InvitationEventData } from '@/lib/invitation/eventLinks';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';
import type { InvitationThemePublicDto } from '@/lib/invitation/themePreview';
import { holdCard } from '@/lib/themeEditorSave';

const mocks = vi.hoisted(() => ({ put: vi.fn(), get: vi.fn(), patch: vi.fn(), push: vi.fn(), overlay: vi.fn() }));

vi.mock('@/lib/api/client', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/api/client')>();
    return { ...actual, api: { ...actual.api, put: mocks.put, get: mocks.get, patch: mocks.patch } };
});
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock('@/hooks/useOverlayHistory', () => ({
    useOverlayHistory: (open: boolean, onClose: () => void) => {
        mocks.overlay(open, onClose);
        return { requestClose: () => undefined };
    },
}));

function lastOverlay() {
    const [open, onClose] = mocks.overlay.mock.calls.at(-1) as [boolean, () => void];
    return { open, onClose };
}

const event = { id: 'e-1', title: 'Our day', eventType: 'WEDDING', theme: null } as unknown as EventDetailResponseDto;
const titled = { ...event, title: 'Our day' } as EventDetailResponseDto;
const saved: FeedLayoutDto = {
    themeSlug: null,
    revision: 3,
    document: defaultFeedLayout(),
    design: null,
    imageUrls: {},
    updatedAt: '2026-11-22T10:00:00Z',
};

// A Save my date theme's public answer. 'rose' is cached; any other slug loads through api.get.
function publicTheme(slug: string) {
    return {
        slug,
        name: slug,
        eventType: 'WEDDING',
        design: SAMPLE_THEME,
        document: SAMPLE_DOCUMENT,
        assetUrls: {},
    } as unknown as InvitationThemePublicDto;
}

let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
    client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } } });
    client.setQueryData(feedLayoutKeys.detail('e-1'), saved);
    client.setQueryData(invitationThemeKeys.publicTheme('rose'), publicTheme('rose'));
    mocks.put.mockReset();
    mocks.get.mockReset();
    mocks.patch.mockReset();
    mocks.push.mockReset();
    mocks.overlay.mockReset();
});

function hideRsvp(session: ReturnType<typeof useFeedEditSession>) {
    act(() => session.store.getState().edit(setFeedBlockVisible('feed-feedRsvp', false)));
}

// The starter prompt reads next-intl, which these tests do not provide.
vi.mock('@/hooks/useFeedStarterPrompt', () => ({ useFeedStarterPrompt: () => undefined }));

// New sections' headings and hints read next-intl, which these tests do not provide: the real Greek messages stand in (KAN-294).
vi.mock('@/hooks/useSectionCopy', async () => {
    const { sectionCopy } = await import('@/lib/invitation/__fixtures__/sectionStart');
    const copy = sectionCopy('el');
    return { useSectionCopy: () => copy };
});
vi.mock('@/hooks/useSectionHinter', async () => {
    const { sectionHinter } = await import('@/lib/invitation/__fixtures__/sectionStart');
    const hinter = sectionHinter('el', 'wedding');
    return { useSectionHinter: () => hinter };
});

describe('useFeedEditSession', () => {
    it('is clean until something changes', () => {
        const { result } = renderHook(() => useFeedEditSession(event, vi.fn()), { wrapper });
        expect(result.current.dirty).toBe(false);
        hideRsvp(result.current);
        expect(result.current.dirty).toBe(true);
    });

    it('draws with the links the layout has now, not those it opened with', async () => {
        client.setQueryData(feedLayoutKeys.detail('e-1'), { ...saved, imageUrls: { bg: '/bg?old' } });
        const { result } = renderHook(() => useFeedEditSession(event, vi.fn()), { wrapper });
        hideRsvp(result.current);
        act(() => void client.setQueryData(feedLayoutKeys.detail('e-1'), { ...saved, imageUrls: { bg: '/bg?renewed' } }));
        await waitFor(() => expect(result.current.media('bg')).toBe('/bg?renewed'));
        expect(result.current.dirty).toBe(true);
    });

    it("renews a picked theme's links while it isn't saved", async () => {
        client.setQueryData(invitationThemeKeys.publicTheme('rose'), { ...publicTheme('rose'), assetUrls: { rose: '/rose?old' } });
        const { result } = renderHook(() => useFeedEditSession(event, vi.fn()), { wrapper });
        await act(() => result.current.pickInvitation('rose'));
        expect(result.current.media('rose')).toBe('/rose?old');
        act(() => void client.setQueryData(invitationThemeKeys.publicTheme('rose'), { ...publicTheme('rose'), assetUrls: { rose: '/rose?renewed' } }));
        await waitFor(() => expect(result.current.media('rose')).toBe('/rose?renewed'));
    });

    it('leaves at once on Cancel with nothing changed', () => {
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        act(() => result.current.cancel());
        expect(onDone).toHaveBeenCalledOnce();
    });

    it('asks before Cancel drops changes, and stays on Stay', () => {
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        hideRsvp(result.current);
        act(() => result.current.cancel());
        expect(result.current.leaving).toBe(true);
        expect(onDone).not.toHaveBeenCalled();
        act(() => result.current.stay());
        expect(result.current.leaving).toBe(false);
        act(() => result.current.cancel());
        act(() => result.current.leave());
        expect(onDone).toHaveBeenCalledOnce();
    });

    it('asks before following a link away, then goes there', () => {
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        hideRsvp(result.current);
        act(() => result.current.leaveTo('/events/e-1/manage?tab=billing'));
        expect(mocks.push).not.toHaveBeenCalled();
        act(() => result.current.leave());
        expect(onDone).toHaveBeenCalledOnce();
        expect(mocks.push).toHaveBeenCalledWith('/events/e-1/manage?tab=billing');
    });

    it('saves with the revision it opened on, then leaves', async () => {
        mocks.put.mockResolvedValue({ revision: 4, updatedAt: '2026-11-22T10:05:00Z' });
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        hideRsvp(result.current);
        // The layout is refetched meanwhile; the save still names the revision edit mode opened on.
        act(() => client.setQueryData(feedLayoutKeys.detail('e-1'), { ...saved, revision: 9 }));
        await act(() => result.current.save());
        expect(mocks.put).toHaveBeenCalledWith(endpoints.events.feedLayout('e-1'), {
            revision: 3,
            themeSlug: null,
            document: result.current.store.getState().document,
        });
        expect(onDone).toHaveBeenCalledOnce();
    });

    // The title typed on the feed (KAN-279) count as a change and are saved after the layout.
    it('saves the typed event text after the layout, then leaves', async () => {
        const order: string[] = [];
        mocks.put.mockImplementation(async () => {
            order.push('layout');
            return { revision: 4, updatedAt: '2026-11-22T10:05:00Z' };
        });
        mocks.patch.mockImplementation(async () => {
            order.push('text');
            return { id: 'e-1' };
        });
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(titled, onDone, null, 'Title'), { wrapper });
        act(() => result.current.eventText.titleText.onChange('Our big day'));
        expect(result.current.dirty).toBe(true);
        hideRsvp(result.current);
        await act(() => result.current.save());
        expect(order).toEqual(['layout', 'text']);
        expect(mocks.patch).toHaveBeenCalledWith(endpoints.events.byId('e-1'), { title: 'Our big day' });
        expect(onDone).toHaveBeenCalledOnce();
    });

    it('undoes the typed title, which then counts as no change', () => {
        const { result } = renderHook(() => useFeedEditSession(titled, vi.fn(), null, 'Title'), { wrapper });
        act(() => result.current.eventText.titleText.onChange('Our big day'));
        expect(result.current.canUndo).toBe(true);
        act(() => result.current.undo());
        expect(result.current.eventText.titleText.value).toBe('Our day');
        expect(result.current.dirty).toBe(false);
        act(() => result.current.redo());
        expect(result.current.eventText.titleText.value).toBe('Our big day');
    });

    it('ignores the typed title where the title is not typed', () => {
        const { result } = renderHook(() => useFeedEditSession(titled, vi.fn()), { wrapper });
        act(() => result.current.eventText.titleText.onChange('Our big day'));
        expect(result.current.dirty).toBe(false);
    });

    it('stays open when the typed event text fails to save', async () => {
        mocks.patch.mockRejectedValue(new Error('down'));
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(titled, onDone, null, 'Title'), { wrapper });
        act(() => result.current.eventText.titleText.onChange('Our big day'));
        await act(() => result.current.save());
        expect(mocks.put).not.toHaveBeenCalled();
        expect(result.current.failed).toBe(true);
        expect(onDone).not.toHaveBeenCalled();
    });

    it('tells the photo limit of an unpaid event apart from another failed save, until the next try', async () => {
        mocks.put.mockRejectedValue(new ApiError(409, { errorCode: 5233 }));
        const { result } = renderHook(() => useFeedEditSession(event, vi.fn()), { wrapper });
        hideRsvp(result.current);
        await act(() => result.current.save());
        expect(result.current).toMatchObject({ failed: true, photoLimit: true, conflict: false });
        mocks.put.mockRejectedValue(new Error('down'));
        await act(() => result.current.save());
        expect(result.current).toMatchObject({ failed: true, photoLimit: false });
    });

    it('just leaves on Save with nothing changed', async () => {
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        await act(() => result.current.save());
        expect(mocks.put).not.toHaveBeenCalled();
        expect(onDone).toHaveBeenCalledOnce();
    });

    it('opens the conflict dialog on a stale revision, and reload leaves', async () => {
        mocks.put.mockRejectedValue(new ApiError(409, { errorCode: 5208 }));
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        hideRsvp(result.current);
        await act(() => result.current.save());
        expect(result.current.conflict).toBe(true);
        expect(onDone).not.toHaveBeenCalled();
        const invalidate = vi.spyOn(client, 'invalidateQueries').mockResolvedValue();
        await act(() => result.current.reload());
        expect(invalidate).toHaveBeenCalledWith({ queryKey: feedLayoutKeys.detail('e-1') });
        expect(onDone).toHaveBeenCalledOnce();
    });

    it('stays and says so on any other failure', async () => {
        mocks.put.mockRejectedValue(new ApiError(500, { errorCode: 5004 }));
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        hideRsvp(result.current);
        await act(() => result.current.save());
        await waitFor(() => expect(result.current.failed).toBe(true));
        expect(onDone).not.toHaveBeenCalled();
    });

    it('sends one save for a double tap', async () => {
        mocks.put.mockResolvedValue({ revision: 4, updatedAt: '2026-11-22T10:05:00Z' });
        const { result } = renderHook(() => useFeedEditSession(event, vi.fn()), { wrapper });
        hideRsvp(result.current);
        await act(async () => {
            await Promise.all([result.current.save(), result.current.save()]);
        });
        expect(mocks.put).toHaveBeenCalledTimes(1);
    });

    it('phone Back asks only with changes, and the layer is closed while a dialog shows', () => {
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        expect(lastOverlay().open).toBe(true);
        act(() => lastOverlay().onClose());
        expect(onDone).toHaveBeenCalledOnce();
        expect(result.current.leaving).toBe(false);

        hideRsvp(result.current);
        act(() => lastOverlay().onClose());
        expect(result.current.leaving).toBe(true);
        expect(onDone).toHaveBeenCalledOnce();
        expect(lastOverlay().open).toBe(false);
        act(() => result.current.stay());
        expect(lastOverlay().open).toBe(true);
    });

    it('keeps the Back layer while saving, and Back does nothing until the save is in', async () => {
        let fail: (error: unknown) => void = () => undefined;
        mocks.put.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        hideRsvp(result.current);
        let saving: Promise<void> = Promise.resolve();
        act(() => {
            saving = result.current.save();
        });
        await waitFor(() => expect(result.current.saving).toBe(true));
        expect(lastOverlay().open).toBe(true);

        // Back took the layer's history entry: it is put straight back, and nothing else happens.
        const { onClose } = lastOverlay();
        mocks.overlay.mockClear();
        act(() => onClose());
        expect(onDone).not.toHaveBeenCalled();
        expect(result.current.leaving).toBe(false);
        await waitFor(() => expect(lastOverlay().open).toBe(true));
        expect(mocks.overlay.mock.calls.some(([open]) => open === false)).toBe(true);

        // A failed save keeps the edits on screen, still behind Back.
        await act(async () => {
            fail(new ApiError(500, { errorCode: 5004 }));
            await saving;
        });
        expect(result.current.failed).toBe(true);
        expect(result.current.dirty).toBe(true);
        expect(lastOverlay().open).toBe(true);
        act(() => lastOverlay().onClose());
        expect(result.current.leaving).toBe(true);
    });

    it('holds links while saving, without asking', async () => {
        let finish: (value: unknown) => void = () => undefined;
        mocks.put.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        hideRsvp(result.current);
        let saving: Promise<void> = Promise.resolve();
        act(() => {
            saving = result.current.save();
        });
        act(() => result.current.leaveTo('/events/e-1/manage'));
        expect(result.current.leaving).toBe(false);
        expect(mocks.push).not.toHaveBeenCalled();
        await act(async () => {
            finish({ revision: 4, updatedAt: '2026-11-22T10:05:00Z' });
            await saving;
        });
        expect(onDone).toHaveBeenCalledOnce();
        expect(result.current.leaving).toBe(false);
    });

    it('closes the Back layer while the conflict dialog shows', async () => {
        mocks.put.mockRejectedValue(new ApiError(409, { errorCode: 5208 }));
        const { result } = renderHook(() => useFeedEditSession(event, vi.fn()), { wrapper });
        hideRsvp(result.current);
        await act(() => result.current.save());
        expect(result.current.conflict).toBe(true);
        expect(lastOverlay().open).toBe(false);
    });

    const dino: EventThemeDto = {
        presetKey: 'dino-mint',
        backgroundColor: '#BFE6E2',
        illustrationUrl: 'https://media.example/dino.webp',
        titleColor: null,
        headingFont: null,
    };
    const P1 = { presetId: 'p-1', theme: dino, applied: false };
    const PLAIN = { presetId: null, theme: null, applied: true };

    it('holds a Save my date theme until Save, then saves the layout on it', async () => {
        mocks.put.mockResolvedValue({ revision: 4, updatedAt: '2026-11-22T11:00:00Z' });
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        await act(() => result.current.pickInvitation('rose'));
        expect(result.current.themeSlug).toBe('rose');
        expect(result.current.dirty).toBe(true);
        expect(mocks.put).not.toHaveBeenCalled();
        await act(() => result.current.save());
        expect(mocks.put).toHaveBeenCalledOnce();
        const [path, body] = mocks.put.mock.calls[0];
        expect(path).toBe(endpoints.events.feedLayout('e-1'));
        expect(body.themeSlug).toBe('rose');
        expect(body.revision).toBe(3);
        expect(body.document.themeId).toBe(SAMPLE_DOCUMENT.themeId);
        expect(onDone).toHaveBeenCalledOnce();
    });

    it('holds a wall preset and writes only the event theme when the layout is unchanged', async () => {
        mocks.put.mockResolvedValue({ theme: dino });
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        await act(() => result.current.pickWall(P1));
        expect(result.current.dirty).toBe(true);
        expect(result.current.wallTheme).toEqual(dino);
        await act(() => result.current.save());
        expect(mocks.put).toHaveBeenCalledOnce();
        expect(mocks.put).toHaveBeenCalledWith(endpoints.events.theme('e-1'), { presetId: 'p-1' });
        expect(onDone).toHaveBeenCalledOnce();
    });

    it('keeps edit mode and the held preset when the theme write fails, and retries only it', async () => {
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        // A layout change a theme pick keeps (the pick clears a background colour).
        hideRsvp(result.current);
        await act(() => result.current.pickWall(P1));
        mocks.put.mockResolvedValueOnce({ revision: 4, updatedAt: '2026-11-22T11:00:00Z' }).mockRejectedValueOnce(new Error('offline'));
        await act(() => result.current.save());
        expect(result.current.failed).toBe(true);
        expect(result.current.dirty).toBe(true);
        expect(onDone).not.toHaveBeenCalled();
        expect(result.current.heldWall).toEqual({ presetId: 'p-1', theme: dino });
        mocks.put.mockResolvedValueOnce({ theme: dino });
        await act(() => result.current.save());
        expect(mocks.put).toHaveBeenCalledTimes(3);
        expect(mocks.put.mock.calls[2]).toEqual([endpoints.events.theme('e-1'), { presetId: 'p-1' }]);
        expect(onDone).toHaveBeenCalledOnce();
    });

    it('drops a held preset picked back to the applied one', async () => {
        const { result } = renderHook(() => useFeedEditSession(event, vi.fn()), { wrapper });
        await act(() => result.current.pickWall(P1));
        await act(() => result.current.pickWall(PLAIN));
        expect(result.current.heldWall).toBeUndefined();
        expect(result.current.dirty).toBe(false);
    });

    // The Theme sheet had colours until 2026-12-27: a feed saved with one keeps it until a card is picked.
    describe('a page colour saved before', () => {
        const openColoured = (theme: EventThemeDto | null = null) => {
            client.setQueryData(feedLayoutKeys.detail('e-1'), {
                ...saved,
                document: { ...defaultFeedLayout(), overrides: { backgroundColor: '#F5E6D3' } },
            });
            return renderHook(() => useFeedEditSession({ ...event, theme } as EventDetailResponseDto, vi.fn()), { wrapper }).result;
        };

        it('stays while nothing is picked', () => {
            const result = openColoured();
            expect(result.current.background).toBe('#F5E6D3');
            expect(result.current.dirty).toBe(false);
        });

        it('goes with a Save my date theme', async () => {
            const result = openColoured();
            await act(() => result.current.pickInvitation('rose'));
            expect(result.current.background).toBeUndefined();
        });

        it('goes with a wall preset', async () => {
            const result = openColoured();
            await act(() => result.current.pickWall(P1));
            expect(result.current.background).toBeUndefined();
            expect(result.current.heldWall).toEqual({ presetId: 'p-1', theme: dino });
        });

        it('goes with "No theme", and comes back with one undo', async () => {
            const result = openColoured(dino);
            await act(() => result.current.pickWall({ ...PLAIN, applied: false }));
            expect(result.current.background).toBeUndefined();
            expect(result.current.heldWall).toEqual({ presetId: null, theme: null });
            expect(result.current.dirty).toBe(true);
            act(() => result.current.store.getState().undo());
            expect(result.current.background).toBe('#F5E6D3');
            expect(result.current.heldWall).toBeUndefined();
            expect(result.current.dirty).toBe(false);
        });
    });

    it('keeps the current theme when a Save my date theme fails to load, and a second tap retries', async () => {
        mocks.get.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(publicTheme('lily'));
        const { result } = renderHook(() => useFeedEditSession(event, vi.fn()), { wrapper });
        await act(() => result.current.pickInvitation('lily'));
        expect(result.current.themeSlug).toBe('');
        expect(result.current.document.themeId).toBe(WALL_THEME_ID);
        expect(result.current.switching).toBe(false);
        await act(() => result.current.pickInvitation('lily'));
        expect(mocks.get).toHaveBeenCalledTimes(2);
        expect(result.current.themeSlug).toBe('lily');
    });

    it('ignores Save while a pick is still loading, and the pick lands after', async () => {
        let finish: (value: unknown) => void = () => undefined;
        mocks.get.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        hideRsvp(result.current);
        let picking: Promise<void> = Promise.resolve();
        act(() => {
            picking = result.current.pickInvitation('lily');
        });
        await act(() => result.current.save());
        expect(mocks.put).not.toHaveBeenCalled();
        expect(onDone).not.toHaveBeenCalled();
        await act(async () => {
            finish(publicTheme('lily'));
            await picking;
        });
        expect(result.current.themeSlug).toBe('lily');
        expect(result.current.dirty).toBe(true);
    });

    it('ignores a pick while Save is on its way', async () => {
        let finish: (value: unknown) => void = () => undefined;
        mocks.put.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        hideRsvp(result.current);
        let saving: Promise<void> = Promise.resolve();
        act(() => {
            saving = result.current.save();
        });
        await act(() => result.current.pickInvitation('rose'));
        expect(result.current.themeSlug).toBe('');
        await act(async () => {
            finish({ revision: 4, updatedAt: '2026-11-22T11:00:00Z' });
            await saving;
        });
        expect(mocks.put).toHaveBeenCalledOnce();
        expect(mocks.put.mock.calls[0][1].themeSlug).toBeNull();
        expect(onDone).toHaveBeenCalledOnce();
    });

    it('never sends the held preset when the layout save conflicts, and reload drops it', async () => {
        mocks.put.mockRejectedValue(new ApiError(409, { errorCode: 5208 }));
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone), { wrapper });
        hideRsvp(result.current);
        await act(() => result.current.pickWall(P1));
        await act(() => result.current.save());
        expect(result.current.conflict).toBe(true);
        expect(mocks.put).toHaveBeenCalledOnce();
        expect(mocks.put.mock.calls[0][0]).toBe(endpoints.events.feedLayout('e-1'));
        vi.spyOn(client, 'invalidateQueries').mockResolvedValue();
        await act(() => result.current.reload());
        expect(mocks.put).toHaveBeenCalledOnce();
        expect(onDone).toHaveBeenCalledOnce();
    });

    it('switches from a Save my date theme back to the wall on a wall pick', async () => {
        const { result } = renderHook(() => useFeedEditSession(event, vi.fn()), { wrapper });
        await act(() => result.current.pickInvitation('rose'));
        await act(() => result.current.pickWall(PLAIN));
        expect(result.current.themeSlug).toBe('');
        expect(result.current.document.themeId).toBe(WALL_THEME_ID);
        expect(result.current.background).toBeUndefined();
        expect(result.current.heldWall).toBeUndefined();
    });

    it("saves the wall layout on 'No theme' without wall themes, keeping the event's own theme", async () => {
        client.setQueryData(feedLayoutKeys.detail('e-1'), { ...saved, themeSlug: 'rose', design: SAMPLE_THEME, document: SAMPLE_DOCUMENT });
        mocks.put.mockResolvedValue({ revision: 4, updatedAt: '2026-11-22T11:00:00Z' });
        const onDone = vi.fn();
        const themed = { ...event, theme: dino } as EventDetailResponseDto;
        const { result } = renderHook(() => useFeedEditSession(themed, onDone), { wrapper });
        expect(result.current.themeSlug).toBe('rose');
        await act(() => result.current.pickWall({ presetId: null, theme: dino, applied: true }));
        expect(result.current.themeSlug).toBe('');
        expect(result.current.heldWall).toBeUndefined();
        expect(result.current.wallTheme).toEqual(dino);
        await act(() => result.current.save());
        expect(mocks.put).toHaveBeenCalledOnce();
        const [path, body] = mocks.put.mock.calls[0];
        expect(path).toBe(endpoints.events.feedLayout('e-1'));
        expect(body.themeSlug).toBeNull();
        expect(body.document.themeId).toBe(WALL_THEME_ID);
        expect(onDone).toHaveBeenCalledOnce();
    });

    // KAN-329: every edit undoes, wall presets and Save my date themes too.
    it('undoes and redoes a wall pick', async () => {
        const { result } = renderHook(() => useFeedEditSession(event, vi.fn()), { wrapper });
        await act(() => result.current.pickWall(P1));
        expect(result.current.store.getState().past).toHaveLength(1);
        act(() => result.current.store.getState().undo());
        expect(result.current.heldWall).toBeUndefined();
        expect(result.current.dirty).toBe(false);
        act(() => result.current.store.getState().redo());
        expect(result.current.heldWall).toEqual({ presetId: 'p-1', theme: dino });
        expect(result.current.wallTheme).toEqual(dino);
    });

    it('brings the held preset back when a Save my date theme pick is undone', async () => {
        const { result } = renderHook(() => useFeedEditSession(event, vi.fn()), { wrapper });
        await act(() => result.current.pickWall(P1));
        await act(() => result.current.pickInvitation('rose'));
        expect(result.current.heldWall).toBeUndefined();
        expect(result.current.themeSlug).toBe('rose');
        act(() => result.current.store.getState().undo());
        expect(result.current.themeSlug).toBe('');
        expect(result.current.heldWall).toEqual({ presetId: 'p-1', theme: dino });
    });

    describe('an older event on a theme saved before the finished look', () => {
        const onRose: FeedLayoutDto = {
            ...saved,
            themeSlug: 'rose',
            document: { ...defaultFeedLayout(), themeId: SAMPLE_DOCUMENT.themeId },
            design: SAMPLE_THEME,
        };
        const older = { ...event, createdAt: '2026-10-01T10:00:00Z' } as EventDetailResponseDto;
        const open = () => {
            client.setQueryData(feedLayoutKeys.detail('e-1'), onRose);
            return renderHook(() => useFeedEditSession(older, vi.fn()), { wrapper }).result;
        };
        const drawn = (result: ReturnType<typeof open>) => hasThemeDesign(result.current.store.getState().document);

        it('takes its design when the same theme is picked again, in one undo step', async () => {
            const result = open();
            const opened = result.current.store.getState().document;
            expect(drawn(result)).toBe(false);
            await act(() => result.current.pickInvitation('rose'));
            expect(drawn(result)).toBe(true);
            expect(result.current.themeSlug).toBe('rose');
            expect(result.current.dirty).toBe(true);
            await act(() => result.current.pickInvitation('rose'));
            expect(result.current.store.getState().past).toHaveLength(1);
            act(() => result.current.store.getState().undo());
            expect(result.current.store.getState().document).toEqual(opened);
            expect(result.current.dirty).toBe(false);
        });

        it("has the theme's background values as soon as the same theme is picked again", async () => {
            const tone = { mean: 0.1, dark: 0.08, light: 0.12 };
            const slotTones = { top: tone, content: null, extra: null };
            client.setQueryData(invitationThemeKeys.publicTheme('rose'), { ...publicTheme('rose'), slotTones });
            const result = open();
            expect(result.current.storedLook.slotTones).toBeNull();
            await act(() => result.current.pickInvitation('rose'));
            expect(result.current.storedLook.slotTones).toEqual(slotTones);
        });

        it("goes back to the plain page with 'No theme'", async () => {
            const result = open();
            await act(() => result.current.pickInvitation('rose'));
            await act(() => result.current.pickWall(PLAIN));
            expect(drawn(result)).toBe(false);
        });
    });

    describe("the event's sessions in the schedules (KAN-326)", () => {
        const session = (id: string, title: string, displayOrder: number) => ({
            id,
            title,
            description: null,
            startAt: '2030-06-20T16:00:00Z',
            locationName: null,
            mapsUrl: null,
            displayOrder,
            isMain: false,
            isSecondary: false,
        });
        const eventData: InvitationEventData = {
            eventType: 'WEDDING',
            title: 'Maria & Nikos',
            timezone: 'Europe/Athens',
            startAt: '2030-06-20T16:00:00Z',
            rsvp: null,
            cover: null,
            location: { name: null, address: null, mapsUrl: null },
            sessions: [session('church', 'Church', 0), session('party', 'Party', 1)],
            joinUrl: null,
        };
        const withSchedule = (sections: InvitationSection[]) => {
            const document = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, ...sections] };
            client.setQueryData(feedLayoutKeys.detail('e-1'), { ...saved, document });
        };
        const icons = (document: InvitationDocument) => document.sections.find((section) => section.type === 'programIcons');

        it('writes them in as edit mode opens, and nothing is left to save', () => {
            withSchedule([SAMPLE_SECTIONS.programIcons]);
            const { result } = renderHook(() => useFeedEditSession(event, vi.fn(), eventData), { wrapper });
            const section = icons(result.current.document);
            expect(section?.type === 'programIcons' && section.data.items.map((item) => [item.id, item.label])).toEqual([
                ['church', 'Church'],
                ['party', 'Party'],
            ]);
            expect(result.current.dirty).toBe(false);
        });

        it('keeps an icon picked on a row with its session, and writes them into a schedule added later', () => {
            withSchedule([SAMPLE_SECTIONS.programIcons]);
            const { result } = renderHook(() => useFeedEditSession(event, vi.fn(), eventData), { wrapper });
            act(() =>
                result.current.store.getState().edit((draft) => {
                    const section = draft.sections.find((item) => item.type === 'programIcons');
                    if (section?.type === 'programIcons') section.data.items[1].icon = { kind: 'preset', key: 'champagne' };
                    draft.sections.push({ ...SAMPLE_SECTIONS.program, id: 'added' });
                }),
            );
            const section = icons(result.current.document);
            expect(section?.type === 'programIcons' && section.data.items.map((item) => [item.id, item.icon])).toEqual([
                ['church', { kind: 'auto' }],
                ['party', { kind: 'preset', key: 'champagne' }],
            ]);
            const added = result.current.document.sections.find((item) => item.id === 'added');
            expect(added?.type === 'program' && added.data.items.map((item) => item.id)).toEqual(['church', 'party']);
        });

        it('keeps the saved rows while the event has no session', () => {
            withSchedule([SAMPLE_SECTIONS.programIcons]);
            const { result } = renderHook(() => useFeedEditSession(event, vi.fn(), { ...eventData, sessions: [] }), { wrapper });
            expect(icons(result.current.document)).toEqual(SAMPLE_SECTIONS.programIcons);
            expect(result.current.dirty).toBe(false);
        });
    });
});

describe('useFeedEditSession with a source (KAN-280)', () => {
    const themeConflict = new ApiError(409, { errorCode: 5201 });
    function source(overrides: Partial<FeedEditSource> = {}): FeedEditSource {
        return {
            layout: {
                document: defaultFeedLayout(),
                theme: SAMPLE_THEME,
                media: () => undefined,
                pageTone: null,
                slotTones: null,
                revision: 7,
                themeSlug: 'rose',
            },
            save: vi.fn().mockResolvedValue({ revision: 8 }),
            isStale: (error) => error === themeConflict,
            saving: false,
            reload: vi.fn().mockResolvedValue(undefined),
            uploadImage: vi.fn(),
            sendPhoto: vi.fn(),
            ...overrides,
        };
    }

    it("opens on the source's layout and saves to it, never to the event", async () => {
        const theme = source();
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone, null, undefined, theme), { wrapper });
        expect(result.current.themeSlug).toBe('rose');
        hideRsvp(result.current);
        await act(() => result.current.save());
        expect(theme.save).toHaveBeenCalledWith({ revision: 7, themeSlug: 'rose', document: result.current.store.getState().document });
        expect(mocks.put).not.toHaveBeenCalled();
        expect(onDone).toHaveBeenCalledOnce();
    });

    it("opens the conflict dialog on the source's stale revision, and reload stays", async () => {
        const theme = source({ save: vi.fn().mockRejectedValue(themeConflict) });
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(event, onDone, null, undefined, theme), { wrapper });
        hideRsvp(result.current);
        await act(() => result.current.save());
        expect(result.current.conflict).toBe(true);
        await act(() => result.current.reload());
        expect(theme.reload).toHaveBeenCalledOnce();
        expect(result.current.conflict).toBe(false);
        expect(onDone).not.toHaveBeenCalled();
    });

    it('says so on any other failure', async () => {
        const theme = source({ save: vi.fn().mockRejectedValue(new ApiError(500, { errorCode: 5004 })) });
        const { result } = renderHook(() => useFeedEditSession(event, vi.fn(), null, undefined, theme), { wrapper });
        hideRsvp(result.current);
        await act(() => result.current.save());
        expect(result.current).toMatchObject({ failed: true, conflict: false });
    });

    // A design with no event yet: everything goes to its source as it changes.
    describe('that saves by itself', () => {
        const autosaving = (status: SaveStatus = 'saved', overrides: Partial<FeedEditSource> = {}) =>
            source({ autosave: { status, retry: vi.fn() }, event: testEventWriter({ saveEvent: vi.fn().mockResolvedValue(titled) }), ...overrides });
        const open = (first: FeedEditSource, onDone = vi.fn()) => {
            const view = renderHook(({ from }) => useFeedEditSession(titled, onDone, null, 'Title', from), { wrapper, initialProps: { from: first } });
            return { ...view, onDone };
        };
        const sent = (from: FeedEditSource) => vi.mocked(from.save).mock.calls.map(([request]) => request);

        it('sends each change at once, undo too, and nothing for opening', () => {
            const from = autosaving();
            const { result } = open(from);
            expect(from.save).not.toHaveBeenCalled();
            const before = result.current.document;
            hideRsvp(result.current);
            expect(sent(from)).toEqual([{ revision: 7, themeSlug: 'rose', document: result.current.document }]);
            act(() => result.current.undo());
            expect(sent(from)).toHaveLength(2);
            expect(sent(from)[1].document).toEqual(before);
            expect(result.current.saving).toBe(false);
            expect(mocks.put).not.toHaveBeenCalled();
        });

        it('sends the typed title to its writer, never to the event, and undo sends the first one back', () => {
            const from = autosaving();
            const { result } = open(from);
            act(() => result.current.eventText.titleText.onChange('Our big day'));
            expect(from.event?.saveEvent).toHaveBeenLastCalledWith({ title: 'Our big day' });
            act(() => result.current.undo());
            expect(from.event?.saveEvent).toHaveBeenLastCalledWith({ title: 'Our day' });
            expect(mocks.patch).not.toHaveBeenCalled();
        });

        it('leaves for a link at once when all is saved, and asks while something is not', () => {
            const first = autosaving();
            const { result, rerender } = open(first);
            hideRsvp(result.current);
            act(() => result.current.leaveTo('/login'));
            expect(mocks.push).toHaveBeenCalledWith('/login');
            for (const status of ['unsaved', 'saving', 'error'] as const) {
                rerender({ from: autosaving(status) });
                act(() => result.current.leaveTo('/login'));
                expect(result.current.leaving).toBe(true);
                act(() => result.current.stay());
            }
            expect(mocks.push).toHaveBeenCalledOnce();
        });

        it('leaves the phone Back to the browser, but for a save that failed', () => {
            const { result, rerender, onDone } = open(autosaving());
            expect(lastOverlay().open).toBe(false);
            rerender({ from: autosaving('unsaved') });
            expect(lastOverlay().open).toBe(false);
            rerender({ from: autosaving('error') });
            expect(lastOverlay().open).toBe(true);
            act(() => lastOverlay().onClose());
            expect(result.current.leaving).toBe(true);
            expect(onDone).not.toHaveBeenCalled();
        });

        it('shows the conflict its source found, and reloads through it', async () => {
            const from = autosaving('conflict');
            const { result } = open(from);
            expect(result.current.conflict).toBe(true);
            await act(() => result.current.reload());
            expect(from.reload).toHaveBeenCalledOnce();
        });

        it('holds back nothing when a change could not be sent', async () => {
            const { result } = open(autosaving('saved', { save: vi.fn().mockRejectedValue(new ApiError(500, {})) }));
            hideRsvp(result.current);
            await act(async () => {});
            expect(result.current).toMatchObject({ failed: false, conflict: false });
        });
    });

    describe('that edits the design too (one theme editor)', () => {
        const pageTone = { mean: 0.8, dark: 0.7, light: 0.9 };
        const content = { design: SAMPLE_THEME, share: { imageId: 'og' }, card: { color: '#AABBCC', imageId: 'card' } };
        const themed = (overrides: Partial<FeedEditSource> = {}) => source({ content, layout: { ...source().layout, pageTone }, ...overrides });
        const open = (theme: FeedEditSource, onDone = vi.fn()) =>
            renderHook(() => useFeedEditSession(event, onDone, null, undefined, theme), { wrapper }).result;
        const recolor = (session: ReturnType<typeof useFeedEditSession>, color: string) =>
            act(() => session.store.getState().editTheme((theme) => void (theme.colors.primary = color)));

        it('shows a colour at once, and asks before leaving with it', () => {
            const session = open(themed());
            expect(session.current.dirty).toBe(false);
            recolor(session.current, '#112233');
            expect(session.current.theme.colors.primary).toBe('#112233');
            expect(session.current.dirty).toBe(true);
            act(() => session.current.cancel());
            expect(session.current.leaving).toBe(true);
        });

        it('undoes a section, a colour and the card in one history', () => {
            const session = open(themed());
            hideRsvp(session.current);
            recolor(session.current, '#112233');
            act(() => session.current.store.getState().editHeld(holdCard({ color: null }, content.card)));
            expect(session.current.content?.card).toEqual({ color: null, imageId: 'card' });
            act(() => session.current.undo());
            expect(session.current.content?.card).toEqual(content.card);
            expect(session.current.theme.colors.primary).toBe('#112233');
            act(() => session.current.undo());
            expect(session.current.theme).toEqual(SAMPLE_THEME);
            act(() => session.current.undo());
            expect(session.current.dirty).toBe(false);
        });

        it('saves the sections, the design, the share image and the card in one call', async () => {
            const theme = themed();
            const onDone = vi.fn();
            const session = open(theme, onDone);
            recolor(session.current, '#112233');
            act(() => session.current.store.getState().editHeld(holdCard({ imageId: 'card-2' }, content.card)));
            await act(() => session.current.save());
            expect(theme.save).toHaveBeenCalledOnce();
            const [request, sent] = vi.mocked(theme.save).mock.calls[0];
            expect(request).toEqual({ revision: 7, themeSlug: 'rose', document: session.current.document });
            expect(sent).toEqual({
                design: { ...SAMPLE_THEME, colors: { ...SAMPLE_THEME.colors, primary: '#112233' } },
                share: { imageId: 'og' },
                card: { color: '#AABBCC', imageId: 'card-2' },
            });
            expect(session.current.dirty).toBe(false);
            expect(onDone).toHaveBeenCalledOnce();
        });

        it("drops the stored picture's lightness once the page picture changes", () => {
            const session = open(themed());
            recolor(session.current, '#112233');
            expect(session.current.pageTone).toEqual(pageTone);
            act(() => session.current.store.getState().editTheme((theme) => void (theme.backgrounds.content.desktop = { mediaId: 'new' })));
            expect(session.current.pageTone).toBeNull();
        });
    });
});

describe('useFeedEditSession on a feed never saved (every section by default)', () => {
    const smd = [{ moduleKey: 'save_my_date', isAvailable: true }];
    const older = { ...event, modules: smd, createdAt: '2026-12-01T10:00:00Z' } as unknown as EventDetailResponseDto;
    const fresh = { ...older, createdAt: '2026-12-22T10:00:00Z' } as unknown as EventDetailResponseDto;

    beforeEach(() => client.setQueryData(feedLayoutKeys.detail('e-1'), null));

    it('opens an older event on every section; Cancel does not ask and Save publishes them untouched', async () => {
        mocks.put.mockResolvedValue({ revision: 1 });
        const onDone = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(older, onDone), { wrapper });
        expect(result.current.document.sections.map((section) => section.type)).toContain('dressCode');
        expect(result.current.dirty).toBe(false);
        act(() => result.current.cancel());
        expect(result.current.leaving).toBe(false);
        expect(onDone).toHaveBeenCalledTimes(1);

        await act(() => result.current.save());
        expect(mocks.put).toHaveBeenCalledTimes(1);
        expect(mocks.put.mock.calls[0][1]).toMatchObject({ revision: 0, document: result.current.document });
        expect(onDone).toHaveBeenCalledTimes(2);
    });

    it('sends nothing for a new event left as it is: guests already see every section', async () => {
        const { result } = renderHook(() => useFeedEditSession(fresh, vi.fn()), { wrapper });
        await act(() => result.current.save());
        expect(mocks.put).not.toHaveBeenCalled();
    });

    it('leaves for Social Feed at once without changes, and asks first with them', () => {
        const then = vi.fn();
        const { result } = renderHook(() => useFeedEditSession(older, vi.fn()), { wrapper });
        act(() => result.current.leaveFor(then));
        expect(then).toHaveBeenCalledTimes(1);
        hideRsvp(result.current);
        act(() => result.current.leaveFor(then));
        expect(then).toHaveBeenCalledTimes(1);
        expect(result.current.leaving).toBe(true);
        act(() => result.current.leave());
        expect(then).toHaveBeenCalledTimes(2);
    });
});
