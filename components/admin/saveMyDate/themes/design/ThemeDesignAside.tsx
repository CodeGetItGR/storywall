'use client';

import '@/components/saveMyDate/editor/editor.css';

import { useTranslations } from 'next-intl';
import { createPortal } from 'react-dom';

import { ThemeDesignPanel } from '@/components/admin/saveMyDate/themes/design/ThemeDesignPanel';
import { Modal } from '@/components/ui/modal';
import { type ThemeDesignOptions, useThemeDesign } from '@/hooks/useThemeDesign';
import type { InvitationThemeStatus } from '@/lib/adminInvitationThemes';

type ThemeDesignAsideProps = ThemeDesignOptions & {
    name: string;
    status: InvitationThemeStatus;
    isDesktop: boolean;
    // Showing the feed as guests will see it: the panel makes way.
    previewing: boolean;
    // On a phone, whether the sheet is up.
    open: boolean;
    onClose: () => void;
};

// Where the theme's design is edited: always open at the right of the feed on a computer, a sheet on a phone. Mounted
// once for both, so an upload on its way survives closing the sheet.
export function ThemeDesignAside({ name, status, isDesktop, previewing, open, onClose, ...options }: ThemeDesignAsideProps) {
    const t = useTranslations('AdminPage.invitationThemes');
    const edit = useThemeDesign(options);
    const panel = <ThemeDesignPanel name={name} status={status} edit={edit} />;

    if (!isDesktop) {
        return (
            <Modal open={open && !previewing} onClose={onClose} variant="sheet" ariaLabel={t('design.open')} closeLabel={t('drawer.close')}>
                <Modal.Body className="smd-editor-sheet flex flex-col gap-5 px-5 pt-5 pb-8 text-sm text-ink">{panel}</Modal.Body>
            </Modal>
        );
    }
    if (previewing) return null;

    return (
        <>
            {/* The room the feed leaves for the panel (ThemeFeedEditor) */}
            <span hidden data-theme-design="" />
            {/* On the body: the feed's page colours and fonts are not the console's */}
            {createPortal(
                <aside
                    aria-label={t('design.open')}
                    className="admin-shell smd-editor-sheet fixed inset-y-0 right-0 z-30 flex w-85 flex-col gap-5 overflow-y-auto overscroll-contain border-l border-border bg-card p-5 font-sans text-sm text-ink"
                >
                    {panel}
                </aside>,
                document.body,
            )}
        </>
    );
}
