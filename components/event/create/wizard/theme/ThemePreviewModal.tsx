'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useId } from 'react';

import { CreateEventWizardButton } from '@/components/event/create/wizard/CreateEventWizardButton';
import { ThemePreviewInvitation } from '@/components/event/create/wizard/theme/ThemePreviewInvitation';
import { InvitationFontFaces } from '@/components/manage/InvitationFontFaces';
import { LoadingState } from '@/components/ui/LoadingState';
import { Modal } from '@/components/ui/modal';
import { useWizardThemePreview } from '@/hooks/useWizardThemePreview';

type Props = {
    // The theme being previewed; null: closed.
    slug: string | null;
    // The theme whose invitation is drawn: the last opened one, kept while the modal closes so it doesn't go blank.
    // Defaults to slug.
    shownSlug?: string | null;
    name: string;
    fontFaces: string;
    onPick: (slug: string) => void;
    onClose: () => void;
};

// A Save my date theme full screen on the wizard's sample event, with Pick theme at the bottom (KAN-345).
export function ThemePreviewModal({ slug, shownSlug, name, fontFaces, onPick, onClose }: Props) {
    const t = useTranslations('CreateEventPage.wizard');
    const { state } = useWizardThemePreview(shownSlug ?? slug);
    const titleId = useId();
    const pick = useCallback(() => {
        if (slug !== null) onPick(slug);
    }, [slug, onPick]);

    return (
        <Modal open={slug !== null} onClose={onClose} size="full" closeLabel={t('close')} labelledBy={titleId} className="bg-white">
            {/* The theme cards' fonts */}
            <InvitationFontFaces css={fontFaces} />

            {/* Header */}
            <header className="flex h-14 shrink-0 items-center px-4 pr-14">
                <h2 id={titleId} className="truncate text-[15px] font-semibold text-ink">
                    {name}
                </h2>
            </header>

            {/* Invitation */}
            <div className="min-h-0 flex-1 overflow-y-auto">
                {state.status === 'loading' && <LoadingState size="md" className="h-full" />}
                {state.status === 'failed' && (
                    <p role="alert" className="flex h-full items-center justify-center p-6 text-sm text-status-danger">
                        {t('theme.previewFailed')}
                    </p>
                )}
                {state.status === 'ready' && <ThemePreviewInvitation event={state.event} layout={state.layout} />}
            </div>

            {/* Pick theme */}
            <footer className="shrink-0 px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                <div className="mx-auto w-full max-w-md">
                    <CreateEventWizardButton label={t('theme.pick')} onClick={pick} />
                </div>
            </footer>
        </Modal>
    );
}
