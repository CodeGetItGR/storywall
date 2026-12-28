'use client';

import { useLocale } from 'next-intl';
import { useCallback } from 'react';

import { InvitationRsvp } from '@/components/feed/rsvp/InvitationRsvp';
import { InvitationRsvpAnswer } from '@/components/feed/rsvp/InvitationRsvpAnswer';
import { RsvpForm } from '@/components/saveMyDate/invitation/sections/info/RsvpForm';
import { useDesignedReply } from '@/hooks/useDesignedReply';
import type { usePublicFeedRsvp } from '@/hooks/usePublicFeedRsvp';
import type { RsvpReply } from '@/lib/invitation/rsvp';
import { rsvpDeadlineLine } from '@/lib/invitationRsvp';

type PublicInvitationRsvpProps = { rsvp: ReturnType<typeof usePublicFeedRsvp>; timezone: string };

// The invitation's RSVP section for a guest without an account: the form, their answer, or that replies are closed.
// A reply made here can't be changed, so the answer has no button.
export function PublicInvitationRsvp({ rsvp, timezone }: PublicInvitationRsvpProps) {
    const language = useLocale() === 'en' ? 'en' : 'el';
    const { view, labels, answered, sessions, keep } = rsvp;
    const designed = useDesignedReply();
    // The design first: it looks at where the guest is while the form still stands there.
    const onSent = useCallback(
        (isYes: boolean, reply: RsvpReply) => {
            designed?.onSent(isYes);
            keep(reply);
        },
        [designed, keep],
    );

    return (
        <InvitationRsvp deadline={view === 'answer' ? null : rsvpDeadlineLine(rsvp.deadline, timezone, language)}>
            {view === 'closed' && (
                <p data-part="message" className="rsvp-closed">
                    {labels.rsvpClosed}
                </p>
            )}
            {view === 'answer' && answered && <InvitationRsvpAnswer labels={labels} answer={answered} sessions={sessions} onChange={null} />}
            {view === 'form' && <RsvpForm labels={labels} send={rsvp.send} sessions={sessions} onSent={onSent} />}
        </InvitationRsvp>
    );
}
