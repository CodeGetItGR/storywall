import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useMemberInvitationRsvp } from '@/hooks/useMemberInvitationRsvp';
import { ApiError } from '@/lib/api/client';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import type { RsvpOutcome, RsvpReply } from '@/lib/invitation/rsvp';

const labels = INVITATION_LABELS.en;
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn() }));
vi.mock('@/lib/api/client', async (original) => ({ ...(await original<typeof import('@/lib/api/client')>()), api: http }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock('next-intl', () => ({ useLocale: () => 'en', useTranslations: () => (key: string) => key }));

const SESSION = '0b0c1f9e-3c1a-4d55-9d1e-6a2c4b9f7a10';

function eventWith({ sessions = [] as unknown[], rsvpDeadline = null as string | null } = {}) {
    return {
        id: 'e1',
        title: 'Maria & Nikos',
        eventType: 'WEDDING',
        modules: ['rsvp', 'schedule'].map((moduleKey) => ({ moduleKey, isAvailable: true, isEnabled: true })),
        schedule: { startAt: '2027-06-01T15:00:00Z', timezone: 'Europe/Athens', rsvpDeadline },
        location: { name: null, address: null },
        coverMedia: null,
        sessions,
    } as unknown as EventDetailResponseDto;
}

const ceremony = { id: SESSION, title: 'Ceremony', displayOrder: 0, rsvpEnabled: true, startAt: null, deletedAt: null };
const rsvpRow = { id: 'r1', eventMemberId: 'm1', attendanceStatus: 'ATTENDING', adultCount: 3, childCount: 1, notes: 'Vegan', phone: null };

const reply = (over: Partial<RsvpReply> = {}): RsvpReply => ({
    guestName: '',
    phone: '',
    email: '',
    website: '',
    attendanceStatus: 'ATTENDING',
    adultCount: 2,
    childCount: 0,
    notes: 'Hi',
    ...over,
});

function mount(props: { event?: EventDetailResponseDto; rsvpId?: string | null; canChange?: boolean } = {}) {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
    return renderHook(
        (next: typeof props) =>
            useMemberInvitationRsvp({
                event: next.event ?? eventWith(),
                memberId: 'm1',
                rsvpId: next.rsvpId ?? null,
                canChange: next.canChange ?? true,
            }),
        {
            wrapper,
            initialProps: props,
        },
    );
}

async function send(result: { current: ReturnType<typeof useMemberInvitationRsvp> }, value: RsvpReply) {
    let outcome: RsvpOutcome | undefined;
    await act(async () => {
        outcome = await result.current.send(value);
    });
    return outcome;
}

beforeEach(() => {
    http.get
        .mockReset()
        .mockImplementation(async (path: string) =>
            path.includes('session') ? [{ id: 's1', rsvpId: 'r1', eventSessionId: SESSION, isAttending: false }] : rsvpRow,
        );
    http.post.mockReset().mockImplementation(async (path: string) => (path.includes('session') ? { id: 's1', rsvpId: 'r1' } : rsvpRow));
    http.patch.mockReset().mockResolvedValue(rsvpRow);
});

describe('useMemberInvitationRsvp', () => {
    it('starts a new reply at one adult and no children, on the form', () => {
        const { result } = mount();
        expect(result.current.screen).toBe('form');
        expect(result.current.initial).toMatchObject({ attending: true, adultCount: 1, childCount: 0 });
        expect(result.current.onCancel).toBeNull();
    });

    it("sends a new reply for the guest's own membership", async () => {
        const { result } = mount();
        expect(await send(result, reply())).toEqual({ ok: true });
        expect(http.post).toHaveBeenCalledTimes(1);
        expect(http.post.mock.calls[0][1]).toMatchObject({
            eventMemberId: 'm1',
            attendanceStatus: 'ATTENDING',
            adultCount: 2,
            childCount: 0,
            notes: 'Hi',
        });
        expect(http.post.mock.calls[0][1]).not.toHaveProperty('phone');
    });

    it('sends a no with the smallest headcount the backend takes', async () => {
        const { result } = mount();
        await send(result, reply({ attendanceStatus: 'DECLINED', adultCount: 0 }));
        expect(http.post.mock.calls[0][1]).toMatchObject({ attendanceStatus: 'DECLINED', adultCount: 1, childCount: 0 });
    });

    it('sends the session answers after the reply', async () => {
        const { result } = mount({ event: eventWith({ sessions: [ceremony] }) });
        await send(result, reply({ sessionAnswers: [{ sessionId: SESSION, attending: true }] }));
        expect(http.post.mock.calls[1][1]).toEqual({ rsvpId: 'r1', eventSessionId: SESSION, isAttending: true });
    });

    it('shows the answer of a guest who replied, and opens the form filled in to change it', async () => {
        const { result } = mount({ event: eventWith({ sessions: [ceremony] }), rsvpId: 'r1' });
        expect(result.current.screen).toBe('loading');
        await waitFor(() => expect(result.current.screen).toBe('answer'));
        expect(result.current.initial).toEqual({
            attending: true,
            adultCount: 3,
            childCount: 1,
            notes: 'Vegan',
            sessionAnswers: [{ sessionId: SESSION, attending: false }],
        });

        act(() => result.current.onChange?.());
        expect(result.current.screen).toBe('form');
        await send(result, reply({ adultCount: 4 }));
        expect(http.patch.mock.calls[0][1]).toMatchObject({ attendanceStatus: 'ATTENDING', adultCount: 4, notes: 'Hi' });
        expect(http.post).not.toHaveBeenCalled();
        act(() => result.current.onSent());
        expect(result.current.screen).toBe('answer');
    });

    it('clears a note the guest took out', async () => {
        const { result } = mount({ rsvpId: 'r1' });
        await waitFor(() => expect(result.current.screen).toBe('answer'));
        await send(result, reply({ notes: '' }));
        expect(http.patch.mock.calls[0][1].notes).toBe('');
    });

    it('goes back to the answer on cancel', async () => {
        const { result } = mount({ rsvpId: 'r1' });
        await waitFor(() => expect(result.current.screen).toBe('answer'));
        act(() => result.current.onChange?.());
        act(() => result.current.onCancel?.());
        expect(result.current.screen).toBe('answer');
    });

    it('offers no change once replies are closed', async () => {
        const { result } = mount({ rsvpId: 'r1', canChange: false });
        await waitFor(() => expect(result.current.screen).toBe('answer'));
        expect(result.current.onChange).toBeNull();
    });

    it('stays on the form when a session answer fails, then updates the same reply', async () => {
        const event = eventWith({ sessions: [ceremony] });
        const { result, rerender } = mount({ event });
        http.post
            .mockImplementationOnce(async () => rsvpRow)
            .mockImplementationOnce(async () => {
                throw new ApiError(500, null, 'down');
            });
        const value = reply({ sessionAnswers: [{ sessionId: SESSION, attending: true }] });
        expect(await send(result, value)).toEqual({ ok: false, message: 'sessionsSubmitError' });
        // The saved reply reaches the member's caches, and the page hands its id down.
        rerender({ event, rsvpId: 'r1' });
        expect(result.current.screen).toBe('form');
        expect(await send(result, value)).toEqual({ ok: true });
        expect(http.patch).toHaveBeenCalledTimes(1);
        act(() => result.current.onSent());
        await waitFor(() => expect(result.current.screen).toBe('answer'));
    });

    it('refuses a reply sent after the date', async () => {
        const { result } = mount({ event: eventWith({ rsvpDeadline: '2020-01-01T00:00:00Z' }) });
        expect(await send(result, reply())).toEqual({ ok: false, message: labels.rsvpClosed });
        expect(http.post).not.toHaveBeenCalled();
    });
});
