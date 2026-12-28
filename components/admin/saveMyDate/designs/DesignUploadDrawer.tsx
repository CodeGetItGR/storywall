'use client';

import { FileArchive, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { AdminDrawer } from '@/components/admin/AdminDrawer';
import { DesignReport } from '@/components/admin/saveMyDate/designs/DesignReport';
import { LoadingState } from '@/components/ui/LoadingState';
import { useDesignUpload } from '@/hooks/useDesignUpload';
import type { AdminInvitationThemeDto } from '@/lib/adminInvitationThemes';
import { adminErrorMessageKey } from '@/lib/adminUtils';

type DesignUploadDrawerProps = {
    // The design the file is a new version of. Without one, the file makes a new design.
    design: Pick<AdminInvitationThemeDto, 'id' | 'eventType' | 'name'> | null;
    onCloseAction: () => void;
    onSavedAction: (designId: string, number: number) => void;
};

// A designer's zip: chosen, checked in the browser, then saved as a version. Nothing goes live here.
export function DesignUploadDrawer({ design, onCloseAction, onSavedAction }: DesignUploadDrawerProps) {
    const t = useTranslations('AdminPage.invitationThemes');
    const tAdmin = useTranslations('AdminPage');
    const { fileName, state, canSave, isBusy, handleFileChange, handleSave } = useDesignUpload({ design, onSavedAction });

    return (
        <AdminDrawer
            open
            size="wide"
            onClose={onCloseAction}
            title={design ? t('designs.newVersion') : t('designs.upload')}
            subtitle={design?.name}
            closeLabel={t('drawer.close')}
            closeDisabled={isBusy}
            footer={
                <div className="ml-auto flex gap-2">
                    <button
                        type="button"
                        onClick={onCloseAction}
                        disabled={isBusy}
                        className="h-9 rounded-md px-3 text-sm font-semibold text-ink-muted hover:text-ink disabled:opacity-50"
                    >
                        {t('drawer.cancel')}
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={!canSave}
                        className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-bold text-white disabled:opacity-50"
                    >
                        {isBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                        {t('designs.saveVersion')}
                    </button>
                </div>
            }
        >
            {/* File */}
            <div className="space-y-1.5">
                <p id="design-zip-label" className="text-[11px] font-bold tracking-wide text-ink-muted uppercase">
                    {t('designs.file')}
                </p>
                <div className="flex flex-wrap items-center gap-3">
                    <label className="relative inline-flex min-h-10 w-fit cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-sm font-semibold text-ink focus-within:ring-2 focus-within:ring-primary/30 hover:bg-canvas has-disabled:cursor-default has-disabled:opacity-50">
                        <FileArchive className="h-4 w-4" aria-hidden="true" />
                        <span id="design-zip-choose">{tAdmin('themeFonts.drawer.fileChoose')}</span>
                        <input
                            type="file"
                            accept=".zip,application/zip"
                            aria-labelledby="design-zip-label design-zip-choose"
                            onChange={handleFileChange}
                            disabled={isBusy}
                            className="sr-only"
                        />
                    </label>
                    {fileName && <span className="min-w-0 font-mono text-[12px] wrap-anywhere text-ink-muted">{fileName}</span>}
                </div>
            </div>

            {/* Check */}
            {state.step === 'checking' && <LoadingState label={t('designs.checking')} className="justify-start" />}
            {state.step === 'unreadable' && (
                <p role="alert" className="text-sm text-status-danger">
                    {t('designs.notZip')}
                </p>
            )}
            {state.step === 'report' && <DesignReport problems={state.problems} fonts={state.fonts} />}

            {/* Upload */}
            {state.step === 'uploading' && state.total > 0 && (
                <p role="status" className="text-sm text-ink">
                    {t('designs.uploaded', { done: state.done, total: state.total })}
                </p>
            )}
            {state.step === 'failed' && (
                <p role="alert" className="text-sm text-status-danger">
                    {tAdmin(`errors.${adminErrorMessageKey(state.error)}`)}
                </p>
            )}
        </AdminDrawer>
    );
}
