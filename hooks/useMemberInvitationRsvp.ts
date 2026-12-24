'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';

import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import { rsvpKeys, useCreateRsvp, useCreateRsvpSessionResponse, useRsvp, useRsvpSessionResponses, useUpdateRsvp } from '@/hooks/useRsvps';
import { isModuleNotAvailableError } from '@/lib/api/errors';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import type { RsvpOutcome, RsvpReply } from '@/lib/invitation/rsvp';
import { isRsvpClosed } from '@/lib/invitation/rsvpSessions';
import { memberRsvpSessions, NEW_MEMBER_REPLY, savedRsvpValues } from '@/lib/invitationRsvp';
import { settleSessionAnswers } from '@/lib/rsvpSessionAnswers';

type MemberRsvpInput = {
    event: EventDetailResponseDto;
    memberId: string | null;
    // The guest's saved reply; null before they reply.
    rsvpId: string | null;
    // Replies are still open.
    canChange: boolean;
};

// The invitation's RSVP for a signed-in guest: the form, or their answer with a way to change it. Replies are the RSVP
// page's own calls, so both places and the host's guest list show the same reply.
export function useMemberInvitationRsvp({ event, memberId, rsvpId, canChange }: MemberRsvpInput) {
    const language = useLocale() === 'en' ? 'en' : 'el';
    const labels = INVITATION_LABELS[language];
    const t = useTranslations('RSVPPage');
    const toErrorMessage = useApiErrorMessage();
    const queryClient = useQueryClient();
    const sessions = useMemo(() => memberRsvpSessions(event, language), [event, language]);
    const saved = useRsvp(rsvpId);
    const responses = useRsvpSessionResponses(sessions.length > 0 ? rsvpId : null);
    const createRsvp = useCreateRsvp(event.id);
    const updateRsvp = useUpdateRsvp(rsvpId ?? '', event.id);
    const answerSession = useCreateRsvpSessionResponse(event.id);
    // The form is open for a guest changing their answer, and while a reply is on its way: a new reply's id arrives before
    // its session answers are saved.
    const [open, setOpen] = useState(false);

    const initial = useMemo(
        () => (saved.data ? savedRsvpValues(saved.data, responses.data ?? [], sessions) : NEW_MEMBER_REPLY),
        [responses.data, saved.data, sessions],
    );

    async function save(reply: RsvpReply) {
        const attending = reply.attendanceStatus === 'ATTENDING';
        const input = {
            attendanceStatus: reply.attendanceStatus,
            // The backend takes one adult or more, and drops a decline's headcount.
            adultCount: attending ? reply.adultCount : 1,
            childCount: attending ? reply.childCount : 0,
            // An empty note clears a saved one.
            notes: reply.notes || (rsvpId ? '' : undefined),
        };
        const rsvp = rsvpId
            ? await updateRsvp.mutateAsync(input)
            : await createRsvp.mutateAsync({ ...input, eventMemberId: memberId ?? '', submittedAt: new Date().toISOString() });
        // The answer shows at once, without the refetch.
        queryClient.setQueryData(rsvpKeys.detail(rsvp.id), rsvp);
        return rsvp.id;
    }

    async function saveSessions(id: string, answers: NonNullable<RsvpReply['sessionAnswers']>) {
        await settleSessionAnswers(
            answers.map((answer) => answerSession.mutateAsync({ rsvpId: id, eventSessionId: answer.sessionId, isAttending: answer.attending })),
        );
        await queryClient.refetchQueries({ queryKey: rsvpKeys.sessionResponses(id) });
    }

    async function send(reply: RsvpReply): Promise<RsvpOutcome> {
        // The page may have been open since before the date.
        if (isRsvpClosed(event.schedule.rsvpDeadline, Date.now())) return { ok: false, message: labels.rsvpClosed };
        if (!memberId) return { ok: false, message: labels.rsvpError };
        setOpen(true);
        let id: string;
        try {
            id = await save(reply);
        } catch (error) {
            return { ok: false, message: isModuleNotAvailableError(error) ? t('moduleUnavailable') : toErrorMessage(error, labels.rsvpError) };
        }
        try {
            if (reply.sessionAnswers?.length) await saveSessions(id, reply.sessionAnswers);
        } catch (error) {
            return { ok: false, message: toErrorMessage(error, t('sessionsSubmitError')) };
        }
        return { ok: true };
    }

    const close = useCallback(() => setOpen(false), []);
    const change = useCallback(() => setOpen(true), []);

    const replied = rsvpId !== null;
    const loading = replied && (saved.isPending || (sessions.length > 0 && responses.isPending));
    const answerScreen = loading ? 'loading' : 'answer';
    const screen: 'form' | 'loading' | 'answer' = !replied || open ? 'form' : answerScreen;
    // Nothing to show an answer from: the section says nothing rather than something wrong.
    const failed = screen === 'answer' && !saved.data;

    return {
        screen,
        failed,
        labels,
        sessions,
        initial,
        send,
        onSent: close,
        onChange: canChange ? change : null,
        onCancel: replied ? close : null,
    };
}
