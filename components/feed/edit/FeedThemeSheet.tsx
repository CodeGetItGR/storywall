'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { FeedEditSheetFrame } from '@/components/feed/edit/FeedEditSheetFrame';
import { type FeedOpeningChoices, FeedOpeningPicker } from '@/components/feed/edit/FeedOpeningPicker';
import { FeedSolidColors } from '@/components/feed/edit/FeedSolidColors';
import { InvitationFontFaces } from '@/components/manage/InvitationFontFaces';
import { ThemePresetRadioGroup, type ThemeRadioOption } from '@/components/manage/ThemePresetRadioGroup';
import { type FontPairings, FontPairingSetting } from '@/components/saveMyDate/editor/typography/FontPairingSetting';
import { focusStillWithThemeSheet, THEME_SHEET_MARK } from '@/lib/themeSheetFocus';

type FeedThemeSheetProps = {
    open: boolean;
    isDesktop: boolean;
    options: ThemeRadioOption[];
    fontFaces: string;
    hasInvitationThemes: boolean;
    disabled: boolean;
    solidDisabled: boolean;
    previewTitle: string | undefined;
    solidColor: string | undefined;
    // The host's font pairings (KAN-338), drawn under the picked design's row; null without a Save my date design.
    pairings?: FontPairings | null;
    // How the invitation opens (KAN-347).
    opening?: FeedOpeningChoices | null;
    onSelect: (choice: string | null) => void;
    onSolidColor: (color: string) => void;
    onClose: () => void;
};

// Looked up as the sheet closes: after an opening's Preview the bar is new, and the button that opened the sheet is gone.
const themesButton = () => (focusStillWithThemeSheet() ? (document.querySelector<HTMLElement>('[data-editor-tour="themes"]') ?? false) : false);

// Its own first focus, unless another dialog holds it: it can come back behind the one that asks about leaving.
const takesFocus = () => !document.activeElement?.closest('[role="dialog"], [role="alertdialog"]');

// Edit mode's Theme sheet (mockup 2026-11-24): one solid colour, then every theme the feed can wear ("No theme" at
// least). Picks are held until Save; while Save runs or a theme loads, the cards and the colours wait.
export function FeedThemeSheet({
    open,
    isDesktop,
    options,
    fontFaces,
    hasInvitationThemes,
    disabled,
    solidDisabled,
    previewTitle,
    solidColor,
    pairings,
    opening,
    onSelect,
    onSolidColor,
    onClose,
}: FeedThemeSheetProps) {
    const t = useTranslations('ManagePage.sections');
    const tFeed = useTranslations('FeedEditor');
    const designId = useId();

    return (
        <FeedEditSheetFrame
            open={open}
            title={t('theme')}
            isDesktop={isDesktop}
            onClose={onClose}
            initialFocus={takesFocus}
            finalFocus={themesButton}
        >
            <div className="flex flex-col gap-5" {...{ [THEME_SHEET_MARK]: true }}>
                {/* Theme fonts */}
                {hasInvitationThemes && <InvitationFontFaces css={fontFaces} />}

                {/* Solid colour */}
                <FeedSolidColors value={solidColor} disabled={solidDisabled} onChange={onSolidColor} />

                {/* Design */}
                <section className="flex flex-col">
                    <h3 id={designId} className="text-[13px] leading-tight font-medium">
                        {tFeed('design')}
                    </h3>
                    <ThemePresetRadioGroup
                        options={options}
                        labelledBy={designId}
                        disabled={disabled}
                        size="large"
                        onDark
                        previewTitle={previewTitle}
                        afterPickedRow={
                            // Font style, right under the picked design (KAN-338)
                            pairings && <FontPairingSetting pairings={pairings} labelClassName="text-[13px] leading-tight font-medium" />
                        }
                        onSelectAction={onSelect}
                    />
                </section>

                {/* Opening */}
                {opening && <FeedOpeningPicker {...opening} />}
            </div>
        </FeedEditSheetFrame>
    );
}
