'use client';

import { useLocale } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';

import type { PublicFeedDto } from '@/lib/api/types';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import type { RsvpSender } from '@/lib/invitation/rsvp';
import { isRsvpClosed, rsvpSessionChoices } from '@/lib/invitation/rsvpSessions';
import { sendPublicFeedRsvp } from '@/lib/publicFeedRsvp';

// The signed-out page's RSVP (KAN-246): the feed's Will you attend? card, whose answers open the invitation's form in a
// sheet. Replies go through the join link, in the page's language. Once sent and closed, the card goes, as a member's does.
export function usePublicFeedRsvp(token: string, feed: PublicFeedDto, now: number | null) {
    const locale = useLocale();
    const language = locale === 'en' ? 'en' : 'el';
    const labels = INVITATION_LABELS[language];
    const sessions = useMemo(() => rsvpSessionChoices(feed.event, language), [feed.event, language]);
    const send = useMemo<RsvpSender>(() => (reply) => sendPublicFeedRsvp(token, language, reply), [token, language]);
    // The answer the guest tapped: the form opens with it picked. Null while the sheet is shut.
    const [opened, setOpened] = useState<boolean | null>(null);
    const [sent, setSent] = useState(false);
    const [done, setDone] = useState(false);

    const deadline = feed.event.rsvp?.deadline ?? null;
    // Asked while the event takes replies and its reply-by date hasn't passed (null until the browser has the time).
    const shown = feed.rsvpOpen && feed.event.rsvp !== null && !done && now !== null && !isRsvpClosed(deadline, now);

    const close = useCallback(() => {
        setOpened(null);
        if (sent) setDone(true);
    }, [sent]);
    const markSent = useCallback(() => setSent(true), []);

    return { shown, deadline, labels, sessions, send, opened, answer: setOpened, close, markSent };
}
