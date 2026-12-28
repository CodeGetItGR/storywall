import type { ComponentProps } from 'react';

import { DesignSection } from '@/components/designs/DesignSection';
import type { ProofEvent } from '@/components/designs/proof/proofEvent';
import { useInvitationCountdown } from '@/hooks/useInvitationCountdown';
import type { DesignWords } from '@/lib/designs/format';
import { countdownValues } from '@/lib/designs/values/countdown';
import { INVITATION_LABELS } from '@/lib/invitation/labels';

export type SheetProps = Omit<ComponentProps<typeof DesignSection>, 'values'> & {
    // The design's own words for the section.
    words: Record<string, DesignWords>;
    event: ProofEvent;
    // Drawn for the hosts, while they edit.
    editing: boolean;
    // Movement is off.
    still: boolean;
};

// The countdown, with its own clock: a tick draws this section again and nothing else.
export function CountdownSheet({ words, event, ...section }: SheetProps) {
    const parts = useInvitationCountdown(event.startAt ?? undefined);
    if (!event.startAt) return null;
    return <DesignSection {...section} values={countdownValues(parts, INVITATION_LABELS[section.lang], words, section.lang)} />;
}
