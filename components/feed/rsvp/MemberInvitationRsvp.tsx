'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { InvitationRsvp } from '@/components/feed/rsvp/InvitationRsvp';
import { InvitationRsvpAnswer } from '@/components/feed/rsvp/InvitationRsvpAnswer';
import { RsvpForm } from '@/components/saveMyDate/invitation/sections/info/RsvpForm';
import { useDesignedReply } from '@/hooks/useDesignedReply';
import { useMemberInvitationRsvp } from '@/hooks/useMemberInvitationRsvp';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { rsvpDeadlineLine } from '@/lib/invitationRsvp';

type MemberInvitationRsvpProps = {
    event: EventDetailResponseDto;
    memberId: string | null;
    rsvpId: string | null;
    // The reply-by date has passed: a guest who replied sees their answer, without a way to change it.
    closed: boolean;
};

// The invitation's RSVP section for a signed-in guest who can reply or has replied. They aren't asked who they are.
export function MemberInvitationRsvp({ event, memberId, rsvpId, closed }: MemberInvitationRsvpProps) {
    const t = useTranslations('RsvpPrompt');
    const language = useLocale() === 'en' ? 'en' : 'el';
    const rsvp = useMemberInvitationRsvp({ event, memberId, rsvpId, canChange: !closed });

    const designed = useDesignedReply();
    const { onSent: showAnswer } = rsvp;
    const onSent = useCallback(
        (isYes: boolean) => {
            designed?.onSent(isYes);
            showAnswer();
        },
        [designed, showAnswer],
    );

    if (rsvp.failed) return null;

    return (
        <InvitationRsvp deadline={closed ? null : rsvpDeadlineLine(event.schedule.rsvpDeadline, event.schedule.timezone, language)}>
            {rsvp.screen === 'loading' && <div className="feed-rsvp-loading" aria-busy="true" />}
            {rsvp.screen === 'answer' && (
                <InvitationRsvpAnswer labels={rsvp.labels} answer={rsvp.initial} sessions={rsvp.sessions} onChange={rsvp.onChange} />
            )}
            {rsvp.screen === 'form' && (
                <RsvpForm
                    labels={rsvp.labels}
                    send={rsvp.send}
                    sessions={rsvp.sessions}
                    initial={rsvp.initial}
                    contact={false}
                    cancel={rsvp.onCancel ? { label: t('cancel'), onCancel: rsvp.onCancel } : undefined}
                    onSent={onSent}
                />
            )}
        </InvitationRsvp>
    );
}
