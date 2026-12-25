import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import { useFeedOpening } from '@/hooks/useFeedOpening';
import { useFeedOpeningPreview } from '@/hooks/useFeedOpeningPreview';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { defaultFeedLayout } from '@/lib/feedLayout';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import { OPENING_SINCE, type OpeningChoice } from '@/lib/openings/openings';
import { OPENINGS } from '@/lib/openings/registry';

const { loadPicture } = vi.hoisted(() => ({ loadPicture: vi.fn(() => Promise.resolve()) }));
vi.mock('next-intl', () => ({ useLocale: () => 'el' }));
vi.mock('next/navigation', () => ({ usePathname: () => '/events/event-1/feed' }));
vi.mock('@/lib/openings/loadPicture', () => ({ loadPicture }));
vi.mock('@/lib/betaFeedback/crashReporter', () => ({ reportCrash: vi.fn() }));

const event = {
    id: 'event-1',
    title: 'Μαρία & Γιώργος',
    eventType: 'WEDDING',
    createdAt: OPENING_SINCE,
    schedule: { startAt: null, timezone: 'Europe/Athens' },
    sessions: [],
} as unknown as EventDetailResponseDto;

function setUp({ createdAt = OPENING_SINCE, saving = false, brokenLook = false, inSheet = true } = {}) {
    // What changes under a running preview.
    const now = { switching: false, inSheet };
    const store = createInvitationEditorStore(defaultFeedLayout());
    const saved = () => store.getState().document as InvitationDocument;
    const hook = renderHook(() => {
        const document = saved();
        const preview = useFeedOpeningPreview();
        const view = {
            opening: document.overrides.opening ?? null,
            ctx: CTX,
            backdrop: null,
            pageBackground: '#FFFFFF',
            defaultLook: null,
            themeId: document.themeId,
            frame: { cover: brokenLook ? (null as never) : SAMPLE_SECTIONS.feedCover },
        };
        const opening = useFeedOpening({
            event: { ...event, createdAt },
            title: 'Μαρία & Νίκος',
            session: { store, saving, switching: now.switching },
            view,
            preview,
            inSheet: now.inSheet,
        });
        return { ...opening, preview };
    });
    const pick = (choice: OpeningChoice) => {
        act(() => hook.result.current.choices!.onPick(choice));
        hook.rerender();
    };
    const change = (next: Partial<typeof now>) => {
        Object.assign(now, next);
        hook.rerender();
    };
    return { ...hook, store, saved, pick, change };
}

const CTX = buildRenderContext(defaultFeedLayout(), SAMPLE_THEME, () => undefined);

beforeEach(() => loadPicture.mockClear());
afterEach(cleanup);

describe('useFeedOpening', () => {
    it("holds the host's pick until Save, and undo takes it back", () => {
        const { result, store, saved, pick, rerender } = setUp();
        expect(result.current.choices!.value).toBe('envelope');
        pick('doors');
        expect(result.current.choices!.value).toBe('doors');
        expect(saved().overrides.opening).toBe('doors');
        act(() => store.getState().undo());
        rerender();
        expect(result.current.choices!.value).toBe('envelope');
        expect(saved().overrides.opening).toBeUndefined();
    });

    it('starts at none for an older event, and leaves the layout alone when nothing changes', () => {
        const { result, saved, pick } = setUp({ createdAt: '2025-01-01T00:00:00Z' });
        expect(result.current.choices!.value).toBe('none');
        pick('none');
        expect(saved().overrides.opening).toBeUndefined();
    });

    it('takes no pick while Save runs', () => {
        const { result, saved, pick } = setUp({ saving: true });
        expect(result.current.choices!.disabled).toBe(true);
        pick('bow');
        expect(saved().overrides.opening).toBeUndefined();
    });

    it('plays the held opening with the title as typed, remembers nothing, and brings the host back', async () => {
        const { result, pick } = setUp();
        pick('glass');
        expect(result.current.shown).toBeNull();
        act(() => result.current.choices!.onPreview());
        await waitFor(() => expect(result.current.shown?.id).toBe('glass'));
        expect(result.current.words.title).toBe('Μαρία & Νίκος');
        expect(result.current.words.mark).toEqual({ kind: 'initials', first: 'Μ', second: 'Ν' });
        act(() => result.current.preview.stop());
        expect(result.current.shown).toBeNull();
        expect(result.current.choices!.returned).toBe(true);
        expect(localStorage).toHaveLength(0);
        act(() => result.current.choices!.onReturned());
        expect(result.current.choices!.returned).toBe(false);
    });

    it('keeps the place the page has right before it changes', async () => {
        const main = document.createElement('main');
        document.body.append(main);
        onTestFinished(() => main.remove());
        vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
        const load = OPENINGS.envelope;
        let arrive = async () => {};
        const spy = vi.spyOn(OPENINGS, 'envelope').mockReturnValue(
            new Promise((resolve) => {
                arrive = () => act(async () => resolve(await load()));
            }),
        );
        onTestFinished(() => spy.mockRestore());
        const { result } = setUp();
        main.scrollTop = 420;
        act(() => result.current.choices!.onPreview());
        expect(result.current.preview.playing).toBe(false);
        // The host scrolls the page over the sheet while it loads.
        main.scrollTop = 300;
        await arrive();
        await waitFor(() => expect(result.current.shown?.id).toBe('envelope'));
        main.scrollTop = 0;
        act(() => result.current.preview.stop());
        expect(main.scrollTop).toBe(300);
    });

    it("leaves the host in the sheet when the opening can't load", async () => {
        const { result, pick } = setUp();
        vi.spyOn(OPENINGS, 'bow').mockRejectedValueOnce(new Error('offline'));
        pick('bow');
        act(() => result.current.choices!.onPreview());
        await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
        expect(result.current.preview.playing).toBe(false);
        expect(result.current.shown).toBeNull();
        // The sheet never left, so the focus stays where it is.
        expect(result.current.choices!.returned).toBe(false);
        expect(result.current.choices!.value).toBe('bow');
    });

    const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 100)));

    it('waits for a theme that is loading before it plays', async () => {
        const { result, change } = setUp();
        act(() => result.current.choices!.onPreview());
        change({ switching: true });
        await settle();
        expect(result.current.shown).toBeNull();
        expect(result.current.preview.loading).toBe(true);
        change({ switching: false });
        await waitFor(() => expect(result.current.shown?.id).toBe('envelope'));
    });

    it('takes no focus back once the host is leaving', async () => {
        const { result, change } = setUp();
        act(() => result.current.choices!.onPreview());
        await waitFor(() => expect(result.current.shown).not.toBeNull());
        change({ inSheet: false });
        act(() => result.current.preview.stop());
        expect(result.current.choices!.returned).toBe(false);
    });

    it("leaves the choices out, not the page, when the look can't be read", () => {
        const { result } = setUp({ brokenLook: true });
        expect(result.current.choices).toBeNull();
        expect(result.current.shown).toBeNull();
    });
});
