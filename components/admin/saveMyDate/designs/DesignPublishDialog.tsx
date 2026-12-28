'use client';

import { Send } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';

type DesignPublishDialogProps = {
    open: boolean;
    // The version to publish. None before the first question.
    number: number | null;
    // Who will see it
    body: string;
    error: string | null;
    isPending: boolean;
    canConfirm: boolean;
    onCloseAction: () => void;
    onConfirmAction: () => void;
};

export function DesignPublishDialog({ open, number, body, error, isPending, canConfirm, onCloseAction, onConfirmAction }: DesignPublishDialogProps) {
    const t = useTranslations('AdminPage.invitationThemes');
    return (
        <ConfirmActionModal
            open={open}
            title={t('designs.publishTitle', { number: number ?? 0 })}
            body={
                <>
                    <p>{body}</p>
                    {error && (
                        <p role="alert" className="mt-2 text-status-danger">
                            {error}
                        </p>
                    )}
                </>
            }
            confirmLabel={t('designs.publish')}
            cancelLabel={t('drawer.cancel')}
            onCloseAction={onCloseAction}
            onConfirmAction={onConfirmAction}
            isConfirming={isPending}
            confirmDisabled={!canConfirm}
            tone="default"
            icon={<Send className="h-5 w-5" aria-hidden="true" />}
            iconTone="neutral"
        />
    );
}
