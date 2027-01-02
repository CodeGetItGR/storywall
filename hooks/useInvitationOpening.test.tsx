import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OPENING_WAIT_MS, useInvitationOpening } from '@/hooks/useInvitationOpening';
import { INVITATION_SCHEMA_VERSION } from '@/lib/invitation/document';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import { loadPicture } from '@/lib/openings/loadPicture';
import { OPENING_SINCE } from '@/lib/openings/openings';
import { openingSeen } from '@/lib/openings/seenStore';

const page = vi.hoisted(() => ({ search: '', demo: false }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(page.search) }));
vi.mock('@/hooks/useIsDemoRoute', () => ({ useIsDemoRoute: () => page.demo }));
vi.mock('@/lib/openings/registry', () => ({ OPENINGS: { envelope: () => Promise.resolve(() => null) } }));
vi.mock('@/lib/openings/loadPicture', () => ({ loadPicture: vi.fn(() => Promise.resolve()) }));
// The real one, unless a test breaks it.
const look = vi.hoisted(() => ({ read: vi.fn(), broken: false }));
vi.mock('@/lib/openings/openingLook', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/openings/openingLook')>();
    return {
        ...actual,
        openingLook: (source: Parameters<typeof actual.openingLook>[0]) => {
            look.read();
            if (look.broken) throw new Error('look');
            return actual.openingLook(source);
        },
    };
});
const report = vi.hoisted(() => ({ crash: vi.fn(), sentry: vi.fn() }));
vi.mock('@/lib/betaFeedback/crashReporter', () => ({ reportCrash: report.crash }));
vi.mock('@sentry/nextjs', () => ({ captureException: report.sentry }));

const ctx = buildRenderContext(
    { schemaVersion: INVITATION_SCHEMA_VERSION, themeId: 't', overrides: {}, sections: [] },
    SAMPLE_THEME,
    (id) => `/${id}.webp`,
);

type Input = Parameters<typeof useInvitationOpening>[0];
const TOP: Input['top'] = {
    opening: null,
    ctx,
    backdrop: null,
    pageBackground: null,
    defaultLook: null,
    themeId: 't',
    frame: { cover: SAMPLE_SECTIONS.feedCover },
};
// The same with a picture behind the page, which has to load before the opening shows.
const PICTURED: Input['top'] = {
    ...TOP,
    backdrop: {
        color: '#efe7ec',
        image: { desktop: '/content-d.webp', mobile: '/content-m.webp' },
        size: 'cover',
        repeat: 'no-repeat',
        position: 'center',
        tiled: false,
        fixed: true,
        cardColor: '#ffffff',
    },
};
const eventCreated = (createdAt: string, startAt: string | null = null) =>
    ({ id: 'e-1', createdAt, schedule: { startAt, timezone: 'Europe/Athens' }, sessions: [] }) as unknown as Input['event'];
const GUEST: Input = { event: eventCreated(OPENING_SINCE), top: TOP, invitation: true, isHost: false, settled: true };

const open = (changes: Partial<Input> = {}) => renderHook((props: Input) => useInvitationOpening(props), { initialProps: { ...GUEST, ...changes } });

beforeEach(() => {
    page.search = '';
    page.demo = false;
    look.broken = false;
    vi.clearAllMocks();
    vi.mocked(loadPicture).mockImplementation(() => Promise.resolve());
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    window.localStorage.clear();
});

describe('useInvitationOpening', () => {
    it('plays once for a guest, and stays up after the tap marks it seen', async () => {
        const { result } = open();
        expect(result.current.waiting).toBe(true);
        await waitFor(() => expect(result.current.shown?.id).toBe('envelope'));
        // The code is here, the dialog isn't on the screen yet.
        expect(result.current).toMatchObject({ waiting: true, arriving: true });
        act(() => result.current.markUp());
        expect(result.current).toMatchObject({ waiting: false, arriving: true });

        act(() => result.current.markSeen());
        expect(openingSeen('e-1')).toBe(true);
        expect(result.current.shown).not.toBeNull();

        act(() => result.current.end());
        expect(result.current).toMatchObject({ shown: null, waiting: false, arriving: false });
    });

    it('stays away the next time, and plays again on request', async () => {
        window.localStorage.setItem('storywall.openingSeen.e-1', '1');
        const { result } = open();
        expect(result.current).toMatchObject({ shown: null, waiting: false, arriving: false });

        act(() => result.current.playAgain?.());
        await waitFor(() => expect(result.current.shown).not.toBeNull());
        // The page stays as it is underneath.
        expect(result.current).toMatchObject({ waiting: false, arriving: false });
    });

    it('waits for the role, then leaves a host alone but lets them watch it', async () => {
        const { result, rerender } = open({ settled: false });
        expect(result.current.waiting).toBe(true);
        rerender({ ...GUEST, isHost: true });
        expect(result.current).toMatchObject({ waiting: false, shown: null });
        act(() => result.current.playAgain?.());
        await waitFor(() => expect(result.current.shown).not.toBeNull());
    });

    it.each<[string, Partial<Input>]>([
        ['on an older event', { event: eventCreated('2026-05-01T09:00:00Z') }],
        ['when the host wants none', { top: { ...TOP, opening: 'none' } }],
        ['on Social Feed', { invitation: false }],
    ])('has nothing to show %s', (_when, changes) => {
        const { result } = open(changes);
        expect(result.current).toMatchObject({ waiting: false, shown: null, playAgain: null });
    });

    it('keeps the button after the event day, without playing by itself', () => {
        const { result } = open({ event: eventCreated(OPENING_SINCE, '2020-01-01T10:00:00Z') });
        expect(result.current).toMatchObject({ waiting: false, shown: null });
        expect(result.current.playAgain).not.toBeNull();
    });

    it.each(['?section=rsvp', '?post=p-1'])('goes straight to what a link points at: %s', (search) => {
        page.search = search;
        const { result, rerender } = open();
        expect(result.current).toMatchObject({ waiting: false, shown: null });
        // The page takes ?section= out of its address right away.
        page.search = '';
        rerender(GUEST);
        expect(result.current).toMatchObject({ waiting: false, shown: null });
        expect(openingSeen('e-1')).toBe(false);
    });

    it('is off in the demo unless its layout asks for one', async () => {
        page.demo = true;
        expect(open().result.current.playAgain).toBeNull();
        const { result } = open({ top: { ...TOP, opening: 'envelope' } });
        await waitFor(() => expect(result.current.shown?.id).toBe('envelope'));
    });

    it("is remembered by the event's real id on the signed-out page", async () => {
        const { result } = open({ seenId: 'real-1' });
        await waitFor(() => expect(result.current.shown).not.toBeNull());
        act(() => result.current.markSeen());
        expect(openingSeen('real-1')).toBe(true);
        expect(openingSeen('e-1')).toBe(false);
    });

    it('is left out, not marked seen, when its pictures are too slow', async () => {
        vi.useFakeTimers();
        vi.mocked(loadPicture).mockImplementation(() => new Promise(() => undefined));
        const { result } = open({ top: PICTURED });
        await act(() => vi.advanceTimersByTimeAsync(OPENING_WAIT_MS - 1));
        expect(result.current.waiting).toBe(true);
        await act(() => vi.advanceTimersByTimeAsync(1));
        expect(result.current).toMatchObject({ waiting: false, arriving: false, shown: null });
        expect(openingSeen('e-1')).toBe(false);
    });

    it('is left out when its dialog never comes, so the page is not held', async () => {
        vi.useFakeTimers();
        const { result } = open();
        await act(() => vi.advanceTimersByTimeAsync(OPENING_WAIT_MS - 1));
        expect(result.current.shown).not.toBeNull();
        expect(result.current.waiting).toBe(true);
        await act(() => vi.advanceTimersByTimeAsync(1));
        expect(result.current).toMatchObject({ waiting: false, arriving: false, shown: null });
        expect(openingSeen('e-1')).toBe(false);
    });

    it('waits for the dialog again on the next visit of it, without holding the page for "again"', async () => {
        const { result } = open();
        await waitFor(() => expect(result.current.shown).not.toBeNull());
        act(() => result.current.markUp());
        act(() => result.current.end());
        act(() => result.current.playAgain?.());
        await waitFor(() => expect(result.current.shown).not.toBeNull());
        expect(result.current.waiting).toBe(false);
    });

    it('is left out when a picture does not load', async () => {
        vi.mocked(loadPicture).mockImplementation(() => Promise.reject(new Error('404')));
        const { result } = open({ top: PICTURED });
        await waitFor(() => expect(result.current.waiting).toBe(false));
        expect(result.current.shown).toBeNull();
        expect(openingSeen('e-1')).toBe(false);
    });

    it('settles when what it is drawn from is rebuilt on every render', async () => {
        // Slow as a real picture, so a reload that renders again shows as renders that never stop.
        vi.mocked(loadPicture).mockImplementation(() => new Promise((resolve) => setTimeout(resolve, 1)));
        let renders = 0;
        const { result } = renderHook(() => {
            renders += 1;
            return useInvitationOpening({ ...GUEST, top: { ...PICTURED, frame: { ...PICTURED.frame } } });
        });
        await waitFor(() => expect(result.current.shown).not.toBeNull());
        const pause = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));
        await pause();
        const settled = renders;
        await pause();
        expect(renders).toBe(settled);
    });

    it('closed without the tap, stays closed for this visit and plays on the next', async () => {
        const { result } = open();
        await waitFor(() => expect(result.current.shown).not.toBeNull());

        act(() => result.current.end());
        expect(result.current).toMatchObject({ shown: null, waiting: false, arriving: false });
        expect(openingSeen('e-1')).toBe(false);

        act(() => result.current.playAgain?.());
        await waitFor(() => expect(result.current.shown).not.toBeNull());
    });

    it("stays up when its look changes and the pictures can't be had", async () => {
        const { result, rerender } = open({ top: PICTURED });
        await waitFor(() => expect(result.current.shown).not.toBeNull());
        vi.mocked(loadPicture).mockImplementation(() => Promise.reject(new Error('offline')));
        await act(async () => rerender({ ...GUEST, top: { ...PICTURED, frame: { ...PICTURED.frame } } }));
        expect(result.current.shown).not.toBeNull();
    });

    it('plays to its end when the host changes or removes it meanwhile', async () => {
        const { result, rerender } = open();
        await waitFor(() => expect(result.current.shown).not.toBeNull());
        act(() => result.current.markUp());
        for (const opening of ['none', 'doors', null]) {
            await act(async () => rerender({ ...GUEST, top: { ...TOP, opening } }));
            expect(result.current).toMatchObject({ waiting: false, arriving: true });
            expect(result.current.shown?.id).toBe('envelope');
        }
        await act(async () => rerender({ ...GUEST, top: { ...TOP, opening: 'none' } }));
        act(() => result.current.end());
        expect(result.current).toMatchObject({ shown: null, waiting: false, arriving: false });
    });

    it('stays up when the role is being read again', async () => {
        vi.useFakeTimers();
        const { result, rerender } = open();
        await act(() => vi.advanceTimersByTimeAsync(0));
        expect(result.current.shown).not.toBeNull();
        act(() => result.current.markUp());
        rerender({ ...GUEST, settled: false });
        expect(result.current.waiting).toBe(false);
        await act(() => vi.advanceTimersByTimeAsync(OPENING_WAIT_MS));
        expect(result.current).toMatchObject({ waiting: false, arriving: true });
        expect(result.current.shown).not.toBeNull();
    });

    it('keeps the one wait when the role is read again while it loads', async () => {
        vi.useFakeTimers();
        vi.mocked(loadPicture).mockImplementation(() => new Promise(() => undefined));
        const { result, rerender } = open({ top: PICTURED });
        await act(() => vi.advanceTimersByTimeAsync(500));
        rerender({ ...GUEST, top: PICTURED, settled: false });
        await act(() => vi.advanceTimersByTimeAsync(OPENING_WAIT_MS - 501));
        expect(result.current.waiting).toBe(true);
        await act(() => vi.advanceTimersByTimeAsync(1));
        expect(result.current).toMatchObject({ waiting: false, shown: null });
    });

    it.each<[string, Partial<Input>]>([
        ['on Social Feed', { invitation: false }],
        ['where the host wants none', { top: { ...TOP, opening: 'none' } }],
        ['after one was seen', { seenId: 'seen-1' }],
    ])('reads no look %s', (_when, changes) => {
        window.localStorage.setItem('storywall.openingSeen.seen-1', '1');
        open(changes);
        expect(look.read).not.toHaveBeenCalled();
    });

    it('is left out, not marked seen, when its look cannot be read', () => {
        look.broken = true;
        const { result } = open();
        expect(result.current).toMatchObject({ waiting: false, arriving: false, shown: null });
        expect(openingSeen('e-1')).toBe(false);
        expect(report.crash).toHaveBeenCalled();
        expect(report.sentry).toHaveBeenCalled();

        act(() => result.current.playAgain?.());
        expect(result.current).toMatchObject({ waiting: false, shown: null });
    });

    it('is taken away when its look can no longer be read while it plays', async () => {
        const { result, rerender } = open();
        await waitFor(() => expect(result.current.shown).not.toBeNull());
        act(() => result.current.markUp());
        look.broken = true;
        rerender({ ...GUEST, top: { ...TOP, frame: { ...TOP.frame } } });
        expect(result.current).toMatchObject({ waiting: false, arriving: false, shown: null });
    });

    // A zoomed iPad mustn't load the phone's picture and then draw the wide one.
    it('loads the picture for the screen, not for what a pinch zoom shows of it', async () => {
        vi.stubGlobal('innerWidth', 500);
        vi.stubGlobal('visualViewport', { width: 500, height: 400, scale: 2 });
        const { result } = open({ top: PICTURED });
        await waitFor(() => expect(result.current.shown).not.toBeNull());
        expect(vi.mocked(loadPicture).mock.calls.map(([url]) => url)).toEqual(['/content-d.webp']);
    });

    it('gives the focus to the invitation at the end', async () => {
        const { result } = open();
        await waitFor(() => expect(result.current.shown).not.toBeNull());
        const invitation = document.createElement('div');
        document.body.append(invitation);
        result.current.pageRef.current = invitation;
        act(() => result.current.end());
        await waitFor(() => expect(document.activeElement).toBe(invitation));
        expect(result.current.shown).toBeNull();
        // Focusable only while it holds the focus: a later click on an empty place mustn't move Tab to the top.
        expect(invitation.getAttribute('tabindex')).toBe('-1');
        invitation.blur();
        expect(invitation.hasAttribute('tabindex')).toBe(false);
        invitation.remove();
    });
});
