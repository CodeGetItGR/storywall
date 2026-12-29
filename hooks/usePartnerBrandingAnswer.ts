'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { eventKeys } from '@/hooks/useEvent';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import { ERROR_CODES, getErrorCode } from '@/lib/api/errors';
import type { PartnerBrandingAcceptanceRequestDto } from '@/lib/api/types';

export type PartnerBrandingChoice = 'accept' | 'decline';

type PartnerBrandingAnswer = { choice: PartnerBrandingChoice; noticeVersion: string };

// Sends the host's answer to a partner the event is linked to. Either answer reloads the event, which then carries no prompt.
export function usePartnerBrandingAnswer(eventId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ choice, noticeVersion }: PartnerBrandingAnswer) => {
            if (choice === 'decline') return api.post<void>(endpoints.events.partnerBrandingDecline(eventId));
            const body: PartnerBrandingAcceptanceRequestDto = { noticeVersion };
            return api.post<void>(endpoints.events.partnerBrandingAcceptance(eventId), body);
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey: eventKeys.detail(eventId) }),
    });
}

// The wording changed since it was shown. Not an error to show: the reloaded event asks again.
export function isOutdatedNotice(error: unknown): boolean {
    return getErrorCode(error) === ERROR_CODES.PARTNER_BRANDING_NOTICE_OUTDATED;
}
