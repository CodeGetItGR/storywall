'use client';

import { VisitorInvitation } from '@/components/feed/visitor/VisitorInvitation';
import { useTrialVisit } from '@/hooks/useTrialVisit';
import { useOpenTrialWizard } from '@/hooks/useTrialWizard';

// Designing an invitation before there is an event. In the layout of both addresses, so taking the invitation's own one keeps
// the same screen.
export default function TryDesignPage() {
    const { id, design, visit, adopt } = useTrialVisit();
    const onPublish = useOpenTrialWizard(id);

    return <VisitorInvitation key={visit} id={id} design={design} onStored={adopt} onPublish={onPublish} />;
}
