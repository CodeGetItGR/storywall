'use client';

import { useLocale } from 'next-intl';

import { SetupWizard } from '@/components/feed/setup/SetupWizard';
import { useEventSessions } from '@/hooks/useEventSessions';
import { useFeedLayout } from '@/hooks/useFeedLayout';
import { useGiftAccount } from '@/hooks/useGiftAccount';
import { useInvitationReadyTexts } from '@/hooks/useInvitationReadyTexts';
import { useIsPrimaryHost } from '@/hooks/useIsPrimaryHost';
import type { EventDetailResponseDto, EventSessionResponseDto } from '@/lib/api/types';
import { readyTextLanguage } from '@/lib/invitation/readyTexts';

const NO_SESSIONS: EventSessionResponseDto[] = [];

// The setup wizard, once everything it fills in is here: the saved invitation, the event's sessions and its gift
// account. Until then the feed stays as it is.
export function InvitationSetup({ event, onClose }: { event: EventDetailResponseDto; onClose: () => void }) {
    const layout = useFeedLayout(event, { enabled: true, forEditing: true });
    const sessions = useEventSessions(event.id);
    const account = useGiftAccount(event.id);
    const canEditAccount = useIsPrimaryHost();
    // Asked for now, so the text step opens with its list already there.
    useInvitationReadyTexts(event.eventType, readyTextLanguage(useLocale()), true);
    if (!layout.isLoaded || sessions.isLoading || account.isLoading) return null;

    return (
        <SetupWizard
            event={event}
            layout={layout}
            sessions={sessions.data ?? event.sessions ?? NO_SESSIONS}
            account={account.data ?? null}
            canEditAccount={canEditAccount}
            onClose={onClose}
        />
    );
}
