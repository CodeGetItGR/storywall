'use client';

import { PartFrame } from '@/components/designs/parts/PartFrame';
import { RsvpForm } from '@/components/saveMyDate/invitation/sections/info/RsvpForm';
import { useReplyThanks } from '@/hooks/useReplyThanks';
import type { InvitationLabels } from '@/lib/invitation/labels';
import type { RsvpSender } from '@/lib/invitation/rsvp';
import type { RsvpSessionChoice } from '@/lib/invitation/rsvpSessions';

type RsvpPartProps = {
    labels: InvitationLabels;
    // Without it nothing is saved, and the guest still sees the thanks.
    send?: RsvpSender;
    // The sessions with RSVP turned on.
    sessions?: RsvpSessionChoice[];
    // «Απαντήστε έως…» (rsvpDeadlineLine). Null without a date.
    deadline?: string | null;
};

// The guest's reply: the form every other invitation has, for a design to dress.
export function RsvpPart({ labels, send, sessions, deadline }: RsvpPartProps) {
    const { reply, isSent, onSent } = useReplyThanks();
    return (
        <PartFrame>
            {/* The box around all of it. A design has one colour for what the reply says, so nothing of that stands outside. */}
            <div ref={reply} data-part="form">
                {/* By when. Whoever has replied isn't asked any more. */}
                {deadline && !isSent && (
                    <p data-part="message" className="dz_message dz_deadline">
                        {deadline}
                    </p>
                )}
                {/* The form, and then the thanks */}
                <RsvpForm labels={labels} send={send} sessions={sessions} onSent={onSent} />
            </div>
        </PartFrame>
    );
}
