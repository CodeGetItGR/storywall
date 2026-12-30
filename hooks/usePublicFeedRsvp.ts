'use client';

import { useLocale } from 'next-intl';
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';

import type { PublicFeedDto } from '@/lib/api/types';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import type { RsvpOutcome, RsvpSender } from '@/lib/invitation/rsvp';
import { isRsvpClosed, rsvpSessionChoices } from '@/lib/invitation/rsvpSessions';
import { type InvitationRsvpView, invitationRsvpView } from '@/lib/invitationRsvp';
import { sendPublicFeedRsvp } from '@/lib/publicFeedRsvp';
import { parsePublicRsvpAnswer, rawPublicRsvpAnswer, savePublicRsvpAnswer, subscribePublicRsvpAnswers } from '@/lib/publicRsvpAnswer';

type PublicFeedRsvpInput = {
    token: string;
    eventId: string;
    feed: PublicFeedDto;
    // Null until the browser has the time.
    now: number | null;
    // The event has Save my date: the form is in the page. Without it, the Will you attend? strip.
    invitation: boolean;
    // The demo's page: a reply is taken as sent, but goes nowhere and is forgotten on a reload.
    isDemo?: boolean;
};

const noStoredAnswer = () => null;

// The signed-out page's RSVP (KAN-246). On an invitation: the form in the page, then the guest's answer, kept in this
// browser. Otherwise the strip, whose answers open the form in a sheet; once sent and closed, the strip goes.
// Replies go through the join link, in the page's language.
export function usePublicFeedRsvp({ token, eventId, feed, now, invitation, isDemo = false }: PublicFeedRsvpInput) {
    const locale = useLocale();
    const language = locale === 'en' ? 'en' : 'el';
    const labels = INVITATION_LABELS[language];
    const sessions = useMemo(() => rsvpSessionChoices(feed.event, language), [feed.event, language]);
    const raw = useSyncExternalStore(subscribePublicRsvpAnswers, () => rawPublicRsvpAnswer(eventId), noStoredAnswer);
    const answered = useMemo(() => parsePublicRsvpAnswer(raw), [raw]);
    const send = useMemo<RsvpSender>(
        () => async (reply) => {
            const outcome: RsvpOutcome = isDemo ? { ok: true } : await sendPublicFeedRsvp(token, language, reply);
            if (outcome.ok && invitation) savePublicRsvpAnswer(eventId, reply, { thisVisitOnly: isDemo });
            return outcome;
        },
        [token, language, invitation, eventId, isDemo],
    );
    // The answer the guest tapped on the strip: the form opens with it picked. Null while the sheet is shut.
    const [opened, setOpened] = useState<boolean | null>(null);
    const [sent, setSent] = useState(false);
    const [done, setDone] = useState(false);

    const deadline = feed.event.rsvp?.deadline ?? null;
    const available = feed.rsvpOpen && feed.event.rsvp !== null && now !== null;
    const closed = isRsvpClosed(deadline, now ?? 0);
    // The strip asks only while there is something to answer.
    const strip = available && !closed && !done ? 'strip' : 'none';
    const view: InvitationRsvpView | 'strip' = invitation
        ? invitationRsvpView({ available, role: 'guest', replied: answered !== null, closed })
        : strip;

    const close = useCallback(() => {
        setOpened(null);
        if (sent) setDone(true);
    }, [sent]);
    const markSent = useCallback(() => setSent(true), []);

    return { view, deadline, labels, sessions, send, answered, opened, answer: setOpened, close, markSent };
}
