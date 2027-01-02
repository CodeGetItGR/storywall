'use client';

import { useLocale } from 'next-intl';
import { useState } from 'react';

import { SetupWizard } from '@/components/feed/setup/SetupWizard';
import { useEventSessions } from '@/hooks/useEventSessions';
import { useFeedLayout } from '@/hooks/useFeedLayout';
import { useGiftAccount } from '@/hooks/useGiftAccount';
import { useInvitationReadyTexts } from '@/hooks/useInvitationReadyTexts';
import { useInvitationSetupRoleQuestion } from '@/hooks/useInvitationSetupRoleQuestion';
import { useIsPrimaryHost } from '@/hooks/useIsPrimaryHost';
import { usePaidEventExtras } from '@/hooks/usePaidEventExtras';
import type { EventDetailResponseDto, EventSessionResponseDto } from '@/lib/api/types';
import { readyTextLanguage } from '@/lib/invitation/readyTexts';

const NO_SESSIONS: EventSessionResponseDto[] = [];

type InvitationSetupProps = {
    event: EventDetailResponseDto;
    // Whether the feed has the Invitation | Social Feed switch.
    hasSwitch: boolean;
    onClose: () => void;
};

// The setup wizard, once everything it fills in is here: the saved invitation, the event's sessions, its gift account and the
// roles it has. Until then the feed stays as it is.
export function InvitationSetup({ event, hasSwitch, onClose }: InvitationSetupProps) {
    const layout = useFeedLayout(event, { enabled: true, forEditing: true });
    const sessions = useEventSessions(event.id);
    const account = useGiftAccount(event.id);
    const canEditAccount = useIsPrimaryHost();
    const { isLoading: rolesLoading, role } = useInvitationSetupRoleQuestion(event);
    // Asked for now, so the text step opens with its list already there.
    useInvitationReadyTexts(event.eventType, readyTextLanguage(useLocale()), true);
    // Not waited for: they join the last step once their prices are here.
    const priced = usePaidEventExtras(event, true);
    const isLoaded = layout.isLoaded && !sessions.isLoading && !account.isLoading && !rolesLoading;
    // Only for the first time: what couldn't be loaded may be tried again under an open wizard, which keeps what was typed.
    const [isOpen, setIsOpen] = useState(isLoaded);
    if (isLoaded && !isOpen) setIsOpen(true);
    if (!isOpen) return null;

    return (
        <SetupWizard
            event={event}
            layout={layout}
            sessions={sessions.data ?? event.sessions ?? NO_SESSIONS}
            account={account.data ?? null}
            canEditAccount={canEditAccount}
            role={role}
            hasSwitch={hasSwitch}
            onClose={onClose}
            priced={priced}
        />
    );
}
