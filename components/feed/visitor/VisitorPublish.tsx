'use client';

import dynamic from 'next/dynamic';

import { InvitationEditorError, InvitationEditorLoading } from '@/components/saveMyDate/editor/InvitationEditorStatus';
import { usePublishedTrial, useTrialPublishing } from '@/hooks/useTrialPublishing';
import type { VisitorTrial } from '@/hooks/useVisitorTrial';
import type { TrialLost } from '@/lib/invitationTrial/workingCopy';
import { type CreateEventTrial, CreateEventTrialContext } from '@/providers/createEvent/CreateEventTrialContext';

const CreateEventDialog = dynamic(() => import('@/components/event/create/wizard/CreateEventDialog'), { ssr: false });

type VisitorPublishProps = { trial: VisitorTrial; onLost: (lost: TrialLost) => void };

// The create wizard over the open design: plan, what is missing, account and payment.
export function VisitorPublish({ trial, onLost }: VisitorPublishProps) {
    const { value, close } = useTrialPublishing(trial, onLost);
    return value && <TrialWizard value={value} onClose={close} />;
}

// The same wizard once the design is an event that isn't paid yet.
export function VisitorPublished({ id, eventId }: { id: string; eventId: string }) {
    const { value, failed, retry, close } = usePublishedTrial(id, eventId);
    return (
        <div className="h-full">
            {failed ? <InvitationEditorError light onRetry={retry} /> : <InvitationEditorLoading light />}
            {/* Wizard */}
            {value && <TrialWizard value={value} onClose={close} />}
        </div>
    );
}

function TrialWizard({ value, onClose }: { value: CreateEventTrial; onClose: () => void }) {
    return (
        <CreateEventTrialContext.Provider value={value}>
            <CreateEventDialog onClose={onClose} />
        </CreateEventTrialContext.Provider>
    );
}
