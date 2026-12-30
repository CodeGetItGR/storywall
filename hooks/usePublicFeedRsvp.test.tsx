import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePublicFeedRsvp } from '@/hooks/usePublicFeedRsvp';
import type { PublicFeedDto } from '@/lib/api/types';
import type { RsvpReply } from '@/lib/invitation/rsvp';

const post = vi.hoisted(() => vi.fn());
vi.mock('@/lib/publicFeedRsvp', () => ({ sendPublicFeedRsvp: post }));
vi.mock('next-intl', () => ({ useLocale: () => 'en' }));

const NOW = Date.parse('2027-05-01T10:00:00Z');
const BEFORE = '2027-05-20T21:00:00Z';
const PASSED = '2027-04-20T21:00:00Z';

const feedWith = (deadline: string | null = BEFORE, rsvpOpen = true) =>
    ({ rsvpOpen, event: { rsvp: { deadline }, sessions: null, timezone: 'Europe/Athens' } }) as unknown as PublicFeedDto;

const reply = {
    guestName: 'Maria',
    phone: '6900000000',
    attendanceStatus: 'ATTENDING',
    adultCount: 2,
    childCount: 1,
    notes: '',
    email: '',
    website: '',
} as RsvpReply;

const mount = (over: Partial<Parameters<typeof usePublicFeedRsvp>[0]> = {}) =>
    renderHook(() => usePublicFeedRsvp({ token: 'tok', eventId: 'e1', feed: feedWith(), now: NOW, invitation: true, ...over }));

beforeEach(() => post.mockReset().mockResolvedValue({ ok: true }));
afterEach(() => window.localStorage.clear());

describe('usePublicFeedRsvp on an invitation', () => {
    it('shows the form, then the answer, which stays when the link is opened again', async () => {
        const { result } = mount();
        expect(result.current.view).toBe('form');
        await act(async () => {
            await result.current.send(reply);
        });
        expect(post).toHaveBeenCalledWith('tok', 'en', reply);
        expect(result.current.view).toBe('answer');
        expect(result.current.answered).toMatchObject({ attending: true, adultCount: 2, childCount: 1 });
        expect(mount().result.current.view).toBe('answer');
        expect(mount({ eventId: 'e2' }).result.current.view).toBe('form');
    });

    it('sends and stores nothing in the demo, but shows the answer', async () => {
        const { result } = mount({ eventId: 'demo', isDemo: true });
        await act(async () => {
            expect(await result.current.send(reply)).toEqual({ ok: true });
        });
        expect(post).not.toHaveBeenCalled();
        expect(window.localStorage).toHaveLength(0);
        expect(result.current.view).toBe('answer');
    });

    it('keeps nothing when the reply is refused', async () => {
        post.mockResolvedValue({ ok: false, message: 'No' });
        const { result } = mount();
        await act(async () => {
            await result.current.send(reply);
        });
        expect(result.current.view).toBe('form');
    });

    it('says replies are closed after the date, or shows the answer given before it', async () => {
        expect(mount({ feed: feedWith(PASSED) }).result.current.view).toBe('closed');
        const { result } = mount();
        await act(async () => {
            await result.current.send(reply);
        });
        expect(mount({ feed: feedWith(PASSED) }).result.current.view).toBe('answer');
    });

    it('shows nothing with RSVP off, or before the browser has the time', () => {
        expect(mount({ feed: feedWith(BEFORE, false) }).result.current.view).toBe('none');
        expect(mount({ now: null }).result.current.view).toBe('none');
    });
});

describe('usePublicFeedRsvp without Save my date', () => {
    it('keeps the strip and its sheet, gone after the date', () => {
        const { result } = mount({ invitation: false });
        expect(result.current.view).toBe('strip');
        act(() => result.current.answer(true));
        expect(result.current.opened).toBe(true);
        act(() => {
            result.current.markSent();
        });
        act(() => result.current.close());
        expect(result.current.view).toBe('none');
        expect(mount({ invitation: false, feed: feedWith(PASSED) }).result.current.view).toBe('none');
    });
});
