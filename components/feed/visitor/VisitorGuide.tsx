'use client';

import { useLocale } from 'next-intl';
import { lazy, Suspense, useCallback, useMemo, useState } from 'react';

import { VisitorGuideEnd } from '@/components/feed/visitor/VisitorGuideEnd';
import { EditorConflictDialog } from '@/components/saveMyDate/editor/EditorConflictDialog';
import { InvitationEditorLoading } from '@/components/saveMyDate/editor/InvitationEditorStatus';
import { useInvitationReadyTexts } from '@/hooks/useInvitationReadyTexts';
import type { PricedExtrasSource } from '@/hooks/usePricedExtras';
import type { VisitorTrial } from '@/hooks/useVisitorTrial';
import { readyTextLanguage } from '@/lib/invitation/readyTexts';
import type { SetupStepId } from '@/lib/invitationSetup/config';
import { trialGiftAccount } from '@/lib/invitationTrial/trialWriter';

const SetupWizard = lazy(() => import('@/components/feed/setup/SetupWizard').then((module) => ({ default: module.SetupWizard })));

type VisitorGuideProps = { trial: VisitorTrial; startOn?: SetupStepId; onClose: () => void; onPublish: () => void };

// The hosts' setup guide on a visitor's invitation: before the editor, and again from it.
export function VisitorGuide({ trial, startOn, onClose, onPublish }: VisitorGuideProps) {
    const { event, reload, plans, setExtras } = trial;
    const { extras } = trial.details;
    const priced = useMemo<PricedExtrasSource>(() => ({ kind: 'trial', plans, extras, setExtras }), [extras, plans, setExtras]);
    // Asked for now, so the text step opens with its list already there.
    useInvitationReadyTexts(event.eventType, readyTextLanguage(useLocale()), true);
    const [reloading, setReloading] = useState(false);
    const onReload = useCallback(() => {
        setReloading(true);
        void reload();
    }, [reload]);

    const end = useCallback(
        (see: () => void) => <VisitorGuideEnd trial={trial} onSee={see} onClose={onClose} onPublish={onPublish} />,
        [onClose, onPublish, trial],
    );

    return (
        <div className="h-full">
            {/* Behind the guide */}
            <InvitationEditorLoading light />
            {/* Guide */}
            <Suspense fallback={null}>
                <SetupWizard
                    event={event}
                    layout={trial.layout}
                    sessions={trial.sessions}
                    account={trialGiftAccount(trial.details)}
                    canEditAccount={false}
                    role={null}
                    hasSwitch={false}
                    onClose={onClose}
                    startOn={startOn}
                    writer={trial.writer}
                    priced={priced}
                    end={end}
                />
            </Suspense>
            {/* Newer changes from another tab */}
            <EditorConflictDialog open={trial.status === 'conflict'} isReloading={reloading} onReload={onReload} />
        </div>
    );
}
