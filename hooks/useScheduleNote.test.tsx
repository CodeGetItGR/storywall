import { cleanup, render, renderHook, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it } from 'vitest';

import { useScheduleNote } from '@/hooks/useScheduleNote';
import type { InvitationEventData } from '@/lib/invitation/eventLinks';
import en from '@/messages/en.json';

afterEach(cleanup);

const HREF = '/events/e-1/tools/schedule';
const session = {
    id: 'church',
    title: 'Church',
    description: null,
    startAt: '2030-06-20T16:00:00Z',
    locationName: null,
    locationAddress: null,
    mapsUrl: null,
    displayOrder: 0,
    isMain: true,
    isSecondary: false,
};
const eventWith = (sessions: InvitationEventData['sessions']) => ({ sessions }) as InvitationEventData;

const noteOf = (event: InvitationEventData | null) => renderHook(() => useScheduleNote(event, HREF)).result.current;

describe('useScheduleNote (KAN-326)', () => {
    it("gives the note, linking to the event's schedule, while the event has no session", () => {
        for (const sessions of [[], null]) {
            const note = noteOf(eventWith(sessions));
            expect(note).toBeDefined();
            render(
                <NextIntlClientProvider locale="en" messages={en}>
                    {note?.('s-1')}
                </NextIntlClientProvider>,
            );
            expect(screen.getByText(en.InvitationEditor.eventLock.note, { exact: false })).toBeTruthy();
            expect(screen.getByRole('link', { name: en.InvitationEditor.eventLock.schedule }).getAttribute('href')).toBe(HREF);
            cleanup();
        }
    });

    it('gives none once the event has a session', () => {
        expect(noteOf(eventWith([session]))).toBeUndefined();
    });

    it('gives none while the event is loading, or for guests', () => {
        expect(noteOf(null)).toBeUndefined();
    });
});
