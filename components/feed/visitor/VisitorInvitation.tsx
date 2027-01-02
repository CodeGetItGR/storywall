'use client';

import { VisitorDesign } from '@/components/feed/visitor/VisitorDesign';
import { VisitorDesignMissing } from '@/components/feed/visitor/VisitorDesignMissing';
import { VisitorPublished } from '@/components/feed/visitor/VisitorPublish';
import { VisitorTrialGone } from '@/components/feed/visitor/VisitorTrialGone';
import { InvitationEditorError, InvitationEditorLoading } from '@/components/saveMyDate/editor/InvitationEditorStatus';
import { useTrialOpening } from '@/hooks/useTrialOpening';
import { useTrialWizard } from '@/hooks/useTrialWizard';
import type { TrialVisit } from '@/lib/invitationTrial/openTrial';

type VisitorInvitationProps = TrialVisit & { onStored: (id: string) => void; onPublish: () => void };

// What an address of /try shows. Mount it once per visit (useTrialVisit).
export function VisitorInvitation({ id, design, onStored, onPublish }: VisitorInvitationProps) {
    const { isOpen: isPublishing } = useTrialWizard(id);
    const { opened, round, reload, lose } = useTrialOpening({ id, design, isPublishing });
    if (opened?.state === 'published' && isPublishing && id) return <VisitorPublished id={id} eventId={opened.eventId} />;

    switch (opened?.state) {
        case 'ready':
            return <VisitorDesign key={round} start={opened.start} onStored={onStored} onLost={lose} reload={reload} onPublish={onPublish} />;
        case 'gone':
            return <VisitorTrialGone trialId={id} signedIn={opened.signedIn} />;
        case 'missing':
            return <VisitorDesignMissing />;
        case 'failed':
            return (
                <div className="h-full">
                    <InvitationEditorError light onRetry={reload} />
                </div>
            );
        // Loading, or on the way to the event it became.
        default:
            return (
                <div className="h-full">
                    <InvitationEditorLoading light />
                </div>
            );
    }
}
