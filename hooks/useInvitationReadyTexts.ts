import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { InvitationReadyText, ReadyTextKind, ReadyTextLanguage } from '@/lib/invitation/readyTexts';

export const invitationReadyTextKeys = {
    list: (eventType: string, language: ReadyTextLanguage, kind: ReadyTextKind = 'INVITATION') => ['invitation-texts', eventType, language, kind] as const,
};

// One event type's ready-made texts of one kind in one language, in the admin's order. Read only while a sheet or
// form that offers them is open: the feed draws nothing from it.
export function useInvitationReadyTexts(eventType: string | null, language: ReadyTextLanguage, enabled: boolean, kind: ReadyTextKind = 'INVITATION') {
    return useQuery({
        queryKey: invitationReadyTextKeys.list(eventType ?? '', language, kind),
        queryFn: () => api.get<InvitationReadyText[]>(endpoints.invitationTexts(eventType ?? '', language, kind)),
        enabled: enabled && Boolean(eventType),
        staleTime: 5 * 60_000,
    });
}
