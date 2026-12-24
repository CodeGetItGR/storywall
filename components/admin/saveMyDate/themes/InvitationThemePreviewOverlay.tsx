'use client';

import { useTranslations } from 'next-intl';

import { ThemePreviewInvitation } from '@/components/event/create/wizard/theme/ThemePreviewInvitation';
import { LoadingState } from '@/components/ui/LoadingState';
import { Modal } from '@/components/ui/modal';
import { useInvitationThemePreview } from '@/hooks/useInvitationThemePreview';

// The theme full screen on the feed, as guests would see it, whatever its status.
export function InvitationThemePreviewOverlay({ themeId, onCloseAction }: { themeId: string; onCloseAction: () => void }) {
    const t = useTranslations('AdminPage.invitationThemes.previewOverlay');
    const { state, name } = useInvitationThemePreview(themeId);

    return (
        <Modal open onClose={onCloseAction} size="full" closeLabel={t('close')} ariaLabel={name ?? t('close')}>
            <Modal.Body className="bg-white">
                {/* Loading */}
                {state.status === 'loading' && <LoadingState size="md" className="h-full" />}

                {/* Failed */}
                {state.status === 'failed' && (
                    <p role="alert" className="flex h-full items-center justify-center p-6 text-sm text-status-danger">
                        {t('failed')}
                    </p>
                )}

                {/* Invitation */}
                {state.status === 'ready' && (
                    <ThemePreviewInvitation event={state.feed.event} layout={state.feed.layout} />
                )}
            </Modal.Body>
        </Modal>
    );
}
