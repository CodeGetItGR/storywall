'use client';

import { useCallback, useState } from 'react';

import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import { isOutdatedNotice, type PartnerBrandingChoice, usePartnerBrandingAnswer } from '@/hooks/usePartnerBrandingAnswer';
import { isNotFoundError } from '@/lib/api/errors';
import type { EventDetailResponseDto, PartnerBrandingNoticeDto } from '@/lib/api/types';

const isSameNotice = (a: PartnerBrandingNoticeDto, b: PartnerBrandingNoticeDto | null) =>
    a.noticeVersion === b?.noticeVersion && a.displayName === b.displayName;

// The setup wizard's partner step: whether the partner linked to the event may be shown in its feed. An answer is sent only when
// the host picked one; without it the question comes back on the next visit.
export function useInvitationSetupPartner({ event, isBusy, onChange }: { event: EventDetailResponseDto; isBusy: () => boolean; onChange: () => void }) {
    const { mutateAsync: sendAnswer } = usePartnerBrandingAnswer(event.id);
    const toErrorMessage = useApiErrorMessage();
    // The words last asked with: once it is answered the event has none, and the step stays as it was.
    const [notice, setNotice] = useState(event.partnerBrandingPrompt);
    const [choice, setChoice] = useState<PartnerBrandingChoice | null>(null);

    // New words need a new answer.
    const latest = event.partnerBrandingPrompt;
    if (latest && !isSameNotice(latest, notice)) {
        setNotice(latest);
        setChoice(null);
    }

    const pick = useCallback(
        (next: PartnerBrandingChoice) => {
            if (isBusy()) return;
            onChange();
            setChoice(next);
        },
        [isBusy, onChange],
    );
    const restore = useCallback(() => setChoice(null), []);

    const save = useCallback(async () => {
        if (!choice || !notice) return;
        try {
            await sendAnswer({ choice, noticeVersion: notice.noticeVersion });
        } catch (cause) {
            // Answered elsewhere, or the partner is no longer linked: nothing is left to answer.
            const isSettled = isNotFoundError(cause);
            if (isSettled || isOutdatedNotice(cause)) setChoice(null);
            if (!isSettled) throw cause;
        }
    }, [choice, notice, sendAnswer]);

    const describe = useCallback((cause: unknown) => (isOutdatedNotice(cause) ? null : toErrorMessage(cause)), [toErrorMessage]);

    return { notice, choice, dirty: choice !== null, pick, restore, save, describe };
}
