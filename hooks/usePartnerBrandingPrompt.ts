'use client';

import { useCallback, useState } from 'react';

import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import { isOutdatedNotice, type PartnerBrandingChoice, usePartnerBrandingAnswer } from '@/hooks/usePartnerBrandingAnswer';
import type { PartnerBrandingNoticeDto } from '@/lib/api/types';

/**
 * The host's answer to a partner the event is linked to. Either answer
 * reloads the event, which then carries no prompt. When the wording has
 * changed since it was shown (5153), the reload brings the new notice back.
 * Closing without an answer hides it until the next visit.
 */
export function usePartnerBrandingPrompt(eventId: string, prompt: PartnerBrandingNoticeDto | null) {
    const toErrorMessage = useApiErrorMessage();
    const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
    const answer = usePartnerBrandingAnswer(eventId);
    const { mutate } = answer;

    const send = useCallback(
        (choice: PartnerBrandingChoice) => {
            if (prompt) mutate({ choice, noticeVersion: prompt.noticeVersion });
        },
        [mutate, prompt],
    );
    const accept = useCallback(() => send('accept'), [send]);
    const decline = useCallback(() => send('decline'), [send]);
    const dismiss = useCallback(() => setDismissedVersion(prompt?.noticeVersion ?? null), [prompt]);

    return {
        prompt,
        open: prompt !== null && prompt.noticeVersion !== dismissedVersion,
        accept,
        dismiss,
        decline,
        pendingChoice: answer.isPending ? answer.variables.choice : null,
        error: answer.error && !isOutdatedNotice(answer.error) ? toErrorMessage(answer.error) : null,
    };
}
