'use client';

import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { SetupReadyButton } from '@/components/feed/setup/SetupReadyButton';
import { VisitorSaveLink } from '@/components/feed/visitor/VisitorSaveLink';
import { useAuth } from '@/hooks/useAuth';
import { useSavedFirst } from '@/hooks/useSavedFirst';
import { useSaveToAccount } from '@/hooks/useSaveToAccount';
import type { VisitorTrial } from '@/hooks/useVisitorTrial';

type VisitorGuideEndProps = {
    trial: Pick<VisitorTrial, 'id' | 'remembered' | 'flush' | 'saveError'>;
    // To the editor.
    onSee: () => void;
    onClose: () => void;
    onPublish: () => void;
};

// What a visitor can do as the guide ends: publish, see the invitation in the editor, or keep it on an account.
export function VisitorGuideEnd({ trial, onSee, onClose, onPublish }: VisitorGuideEndProps) {
    const t = useTranslations('InvitationEditor');
    const tSetup = useTranslations('InvitationSetup');
    const tTrial = useTranslations('InvitationTrial');
    const isAdmin = useAuth().user?.role === 'ADMIN';
    const { flush, saveError } = trial;
    // The plans open over the editor, so closing them leaves the visitor there.
    const publish = useCallback(() => {
        onClose();
        onPublish();
    }, [onClose, onPublish]);
    // The editor says what wasn't saved, and has Retry. Newer changes elsewhere have their own message here.
    const refused = useCallback(() => {
        if (saveError() !== 'newer') onClose();
    }, [onClose, saveError]);
    const publishing = useSavedFirst(flush, publish, refused);
    const account = useSaveToAccount(trial, refused);

    return (
        <div className="flex w-full flex-col items-center gap-2.5">
            {/* Publish */}
            {isAdmin ? (
                <p className="text-[15px] text-ink-muted">{tTrial('adminNote')}</p>
            ) : (
                <SetupReadyButton main onClick={publishing.run} disabled={publishing.waiting} aria-busy={publishing.waiting}>
                    {publishing.waiting && <Loader2 className="size-4.5 animate-spin" aria-hidden="true" />}
                    {t('publish')}
                </SetupReadyButton>
            )}
            {/* See it */}
            <SetupReadyButton main={isAdmin} onClick={onSee}>
                {tSetup('see')}
            </SetupReadyButton>
            {/* Keep it on an account */}
            {account && <VisitorSaveLink {...account} className="text-[15px]" />}
        </div>
    );
}
