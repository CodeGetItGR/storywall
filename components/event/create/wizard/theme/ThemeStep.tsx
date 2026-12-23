'use client';

import { useTranslations } from 'next-intl';

import { EventThemeStep } from '@/components/event/create/EventThemeStep';
import { CREATE_EVENT_WIZARD_HEADING_ID } from '@/components/event/create/wizard/createEventWizardIds';
import { ThemePreviewButton } from '@/components/event/create/wizard/theme/ThemePreviewButton';
import { ThemePreviewModal } from '@/components/event/create/wizard/theme/ThemePreviewModal';
import { InvitationFontFaces } from '@/components/manage/InvitationFontFaces';
import { ThemePresetRadioGroup, type ThemeRadioOption } from '@/components/manage/ThemePresetRadioGroup';
import { LoadingState } from '@/components/ui/LoadingState';
import { useThemePreviewPick } from '@/hooks/useThemePreviewPick';
import { themePreviewTitle } from '@/lib/eventTheme';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';

export function ThemeStep() {
    const t = useTranslations('CreateEventPage.wizard.theme');
    const tTheme = useTranslations('ManagePage.settings.theme');
    const { saveMyDateThemes: smd, title, error } = useCreateEventForm();
    const preview = useThemePreviewPick(smd.select);

    function renderPreviewButton(option: ThemeRadioOption) {
        return <ThemePreviewButton option={option} onOpen={preview.open} />;
    }

    return (
        <div className="flex flex-col gap-2">
            {/* Heading */}
            <h1 id={CREATE_EVENT_WIZARD_HEADING_ID} className="font-editorial text-[28px] leading-[1.15] tracking-[-0.02em] text-ink">
                {t('heading')}
            </h1>
            <p className="text-[15px] text-[#6f6257]">{t('line')}</p>

            {/* Themes */}
            {!smd.uses && <EventThemeStep showHint={false} />}
            {smd.uses && smd.isLoading && <LoadingState label={tTheme('loading')} className="mt-4 justify-start" />}
            {smd.uses && !smd.isLoading && (
                <section>
                    <InvitationFontFaces css={smd.fontFaces} />
                    {/* Error: above the themes, which are longer than the screen */}
                    {error && (
                        <p role="alert" className="mt-2 mb-3 text-sm text-status-danger">
                            {error}
                        </p>
                    )}
                    <ThemePresetRadioGroup
                        options={smd.options}
                        labelledBy={CREATE_EVENT_WIZARD_HEADING_ID}
                        disabled={false}
                        size="large"
                        previewTitle={themePreviewTitle(title)}
                        onSelectAction={smd.select}
                        below={renderPreviewButton}
                    />
                </section>
            )}

            {/* Preview */}
            {smd.uses && (
                <ThemePreviewModal
                    slug={preview.previewSlug}
                    shownSlug={preview.shownSlug}
                    name={preview.shownSlug === null ? '' : smd.nameOf(preview.shownSlug)}
                    fontFaces={smd.fontFaces}
                    onPick={preview.pick}
                    onClose={preview.close}
                />
            )}
        </div>
    );
}
