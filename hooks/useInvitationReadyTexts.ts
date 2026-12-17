import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { InvitationReadyText, ReadyTextLanguage } from '@/lib/invitation/readyTexts';

export const invitationReadyTextKeys = {
    list: (eventType: string, language: ReadyTextLanguage) => ['invitation-texts', eventType, language] as const,
};

// One event type's ready-made texts in one language, in the admin's order. Read only while the invitation text
// section's sheet is open: the feed draws nothing from it.
export function useInvitationReadyTexts(eventType: string | null, language: ReadyTextLanguage, enabled: boolean) {
    return useQuery({
        queryKey: invitationReadyTextKeys.list(eventType ?? '', language),
        queryFn: () => api.get<InvitationReadyText[]>(endpoints.invitationTexts(eventType ?? '', language)),
        enabled: enabled && Boolean(eventType),
        staleTime: 5 * 60_000,
    });
}
