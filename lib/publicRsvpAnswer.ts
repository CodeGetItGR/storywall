import type { RsvpReply, RsvpSessionAnswer } from '@/lib/invitation/rsvp';
import type { RsvpAnswer } from '@/lib/invitationRsvp';

// What a guest without an account answered on an event's invitation, kept in this browser so opening the link again
// shows it (owner, 2026-12-22). Only the answer: never the name, phone, email or note. A blocked or full store keeps it
// in memory for this visit.
const memory = new Map<string, string>();
const listeners = new Set<() => void>();

const key = (eventId: string) => `storywall.publicRsvp.${eventId}`;

// The stored text: the same string until it changes, so it can be a store's snapshot.
export function rawPublicRsvpAnswer(eventId: string): string | null {
    try {
        return window.localStorage.getItem(key(eventId)) ?? memory.get(eventId) ?? null;
    } catch {
        return memory.get(eventId) ?? null;
    }
}

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0;

function isSessionAnswer(value: unknown): value is RsvpSessionAnswer {
    const answer = value as Partial<RsvpSessionAnswer> | null;
    return typeof answer?.sessionId === 'string' && typeof answer.attending === 'boolean';
}

export function parsePublicRsvpAnswer(raw: string | null): RsvpAnswer | null {
    if (!raw) return null;
    try {
        const { attending, adultCount, childCount, sessionAnswers } = JSON.parse(raw) as Partial<RsvpAnswer>;
        if (typeof attending !== 'boolean' || !isCount(adultCount) || !isCount(childCount)) return null;
        return { attending, adultCount, childCount, sessionAnswers: Array.isArray(sessionAnswers) ? sessionAnswers.filter(isSessionAnswer) : [] };
    } catch {
        return null;
    }
}

export function storedPublicRsvpAnswer(eventId: string): RsvpAnswer | null {
    return parsePublicRsvpAnswer(rawPublicRsvpAnswer(eventId));
}

// thisVisitOnly: kept in memory and gone on a reload (the demo, which saves nothing).
export function savePublicRsvpAnswer(eventId: string, reply: RsvpReply, { thisVisitOnly = false }: { thisVisitOnly?: boolean } = {}): void {
    const answer: RsvpAnswer = {
        attending: reply.attendanceStatus === 'ATTENDING',
        adultCount: reply.adultCount,
        childCount: reply.childCount,
        sessionAnswers: reply.sessionAnswers ?? [],
    };
    const raw = JSON.stringify(answer);
    if (thisVisitOnly) memory.set(eventId, raw);
    else {
        try {
            window.localStorage.setItem(key(eventId), raw);
        } catch {
            memory.set(eventId, raw);
        }
    }
    listeners.forEach((listener) => listener());
}

export function subscribePublicRsvpAnswers(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
