'use client';

import { useLocale, useTranslations } from 'next-intl';

import { InvitationRsvp } from '@/components/feed/rsvp/InvitationRsvp';
import { RsvpForm } from '@/components/saveMyDate/invitation/sections/info/RsvpForm';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import { memberRsvpSessions, rsvpDeadlineLine } from '@/lib/invitationRsvp';

type InvitationRsvpPictureProps = {
    event: EventDetailResponseDto;
    // The reply-by date has passed: only that replies are closed.
    closed?: boolean;
    // Tells a host why the button is off.
    note?: boolean;
};

// The invitation's RSVP section as guests see it, for someone who can't reply: a host, edit mode, a guest who missed the
// date.
export function InvitationRsvpPicture({ event, closed = false, note = false }: InvitationRsvpPictureProps) {
    const t = useTranslations('RsvpPrompt');
    const language = useLocale() === 'en' ? 'en' : 'el';
    const labels = INVITATION_LABELS[language];

    return (
        <InvitationRsvp deadline={rsvpDeadlineLine(event.schedule.rsvpDeadline, event.schedule.timezone, language)}>
            {closed ? (
                <p data-part="message" className="rsvp-closed">{labels.rsvpClosed}</p>
            ) : (
                <RsvpForm labels={labels} sessions={memberRsvpSessions(event, language)} locked note={note ? t('hostNote') : undefined} />
            )}
        </InvitationRsvp>
    );
}
