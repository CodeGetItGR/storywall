'use client';

import { ArrowLeft, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { DesignPreview, type DesignPreviewWidth } from '@/components/admin/saveMyDate/designs/DesignPreview';
import { DesignPublishDialog } from '@/components/admin/saveMyDate/designs/DesignPublishDialog';
import { DesignUploadDrawer } from '@/components/admin/saveMyDate/designs/DesignUploadDrawer';
import { DesignVersionsTable } from '@/components/admin/saveMyDate/designs/DesignVersionsTable';
import { InvitationThemeSegmented } from '@/components/admin/saveMyDate/themes/InvitationThemeSegmented';
import { InvitationThemeStatusPill } from '@/components/admin/saveMyDate/themes/InvitationThemeStatusPill';
import { AppLink } from '@/components/ui/AppLink';
import { LoadingState } from '@/components/ui/LoadingState';
import { useDesignPage } from '@/hooks/useDesignPage';
import { routes } from '@/lib/routes';

// Save my date → Themes → one uploaded design: its versions, and the chosen one drawn with a sample event.
export function DesignPage({ designId, still }: { designId: string; still?: boolean }) {
    const t = useTranslations('AdminPage.invitationThemes');
    const tAdmin = useTranslations('AdminPage');
    const tPreview = useTranslations('AdminPage.accounts.emails');
    const page = useDesignPage(designId);
    const { design, versions, preview, publishing } = page;
    const [width, setWidth] = useState<DesignPreviewWidth>('phone');
    const widths = [
        { value: 'phone', label: tPreview('previewPhone') },
        { value: 'desktop', label: tPreview('previewDesktop') },
    ] as const;

    return (
        <div className="mx-auto max-w-6xl px-4 pt-5 pb-16 text-[15px] sm:px-6 lg:px-8 lg:pt-6 lg:pb-10">
            {/* Back to the themes */}
            <AppLink
                href={routes.saveMyDateAdmin.themes}
                className="mb-3 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink"
            >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {t('title')}
            </AppLink>

            {page.isLoading && <LoadingState className="justify-start py-6" />}
            {page.error && (
                <p role="alert" className="text-sm text-status-danger">
                    {page.error}
                </p>
            )}

            {design && versions && (
                <>
                    {/* Header */}
                    <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-[11px] font-bold tracking-[0.14em] text-primary-dark uppercase">{tAdmin('eyebrow')}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-3">
                                <h1 className="min-w-0 text-2xl font-extrabold tracking-tight wrap-anywhere text-ink sm:text-3xl">{design.name}</h1>
                                <InvitationThemeStatusPill status={design.status} />
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={page.openUpload}
                            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white"
                        >
                            <Upload className="h-4 w-4" aria-hidden="true" />
                            {t('designs.newVersion')}
                        </button>
                    </header>

                    {/* Versions */}
                    <section aria-labelledby="design-versions" className="mb-6">
                        <h2 id="design-versions" className="mb-2 text-base font-bold text-ink">
                            {t('designs.versions')}
                        </h2>
                        <div className="overflow-hidden rounded-xl border border-border bg-card">
                            <DesignVersionsTable
                                versions={versions}
                                shownNumber={page.shownNumber}
                                onShowAction={page.pickVersion}
                                onPublishAction={publishing.ask}
                            />
                        </div>
                    </section>

                    {/* Preview */}
                    {page.shownNumber !== null && (
                        <section aria-labelledby="design-preview">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                                <h2 id="design-preview" className="text-base font-bold text-ink">
                                    {t('designs.preview')}
                                </h2>
                                <InvitationThemeSegmented label={tPreview('previewWidth')} options={widths} value={width} onChangeAction={setWidth} />
                            </div>
                            {preview.isLoading && <LoadingState className="justify-start py-6" />}
                            {preview.error && (
                                <p role="alert" className="text-sm text-status-danger">
                                    {preview.error}
                                </p>
                            )}
                            {preview.design && (
                                <DesignPreview
                                    key={page.shownNumber}
                                    design={preview.design}
                                    eventType={design.eventType}
                                    fonts={preview.fonts}
                                    width={width}
                                    still={still}
                                    onBrokenAction={preview.handleBroken}
                                />
                            )}
                        </section>
                    )}

                    {/* Publish */}
                    <DesignPublishDialog
                        open={publishing.isOpen}
                        number={publishing.number}
                        body={publishing.body ?? ''}
                        error={publishing.error}
                        isPending={publishing.isPending}
                        canConfirm={publishing.canConfirm}
                        onCloseAction={publishing.close}
                        onConfirmAction={publishing.confirm}
                    />

                    {/* New version */}
                    {page.isUploading && <DesignUploadDrawer design={design} onCloseAction={page.closeUpload} onSavedAction={page.handleUploaded} />}
                </>
            )}
        </div>
    );
}
