import { DesignSection } from '@/components/designs/DesignSection';
import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import { useInvitationCountdown } from '@/hooks/useInvitationCountdown';
import { countdownValues } from '@/lib/designs/values/countdown';
import { INVITATION_LABELS } from '@/lib/invitation/labels';

// The countdown, with its own clock: a tick draws this section again and nothing else. Without a date only the host who
// edits sees it, at zero.
export function DesignCountdown({ base, words, design: { event }, isEditing }: FeedDrawing) {
    const { startAt } = event.schedule;
    const left = useInvitationCountdown(startAt ?? undefined);
    if (!startAt && !isEditing) return null;
    return <DesignSection {...base} values={countdownValues(left, INVITATION_LABELS[base.lang], words, base.lang, base.section)} />;
}
