'use client';

import { useTranslations } from 'next-intl';
import { useId, useRef } from 'react';

import { FeedEditSheetFrame } from '@/components/feed/edit/FeedEditSheetFrame';
import { FeedThemeTabs } from '@/components/feed/edit/FeedThemeTabs';
import { InvitationFontFaces } from '@/components/manage/InvitationFontFaces';
import { ThemePresetRadioGroup, type ThemeRadioOption } from '@/components/manage/ThemePresetRadioGroup';
import { FontPairingList, type FontPairings } from '@/components/saveMyDate/editor/typography/FontPairingList';
import { useFeedThemeTab } from '@/hooks/useFeedThemeTab';
import { useScrollTopOnChange } from '@/hooks/useScrollTopOnChange';

type FeedThemeSheetProps = {
    open: boolean;
    isDesktop: boolean;
    options: ThemeRadioOption[];
    fontFaces: string;
    hasInvitationThemes: boolean;
    disabled: boolean;
    previewTitle: string | undefined;
    // The host's font pairings (KAN-338), on their own tab; null without a Save my date design.
    pairings?: FontPairings | null;
    onSelect: (choice: string | null) => void;
    onClose: () => void;
};

// Edit mode's Theme sheet (mockup 2026-11-24): every theme the feed can wear, "No theme", the white page, first. It
// offers no colours of its own (owner 2026-12-27: the themes are enough). With a Save my date design on, its font
// pairings are the sheet's second tab (same day: between the cards they split the grid and moved with every pick).
// Picks are held until Save; while Save runs or a theme loads, the cards wait.
export function FeedThemeSheet({
    open,
    isDesktop,
    options,
    fontFaces,
    hasInvitationThemes,
    disabled,
    previewTitle,
    pairings,
    onSelect,
    onClose,
}: FeedThemeSheetProps) {
    const t = useTranslations('ManagePage.sections');
    const tFeed = useTranslations('FeedEditor');
    const designId = useId();
    const scrollRef = useRef<HTMLDivElement>(null);
    const offered = pairings && pairings.presets.length > 0 ? pairings : null;
    const { tab, setTab, tabId, panelId } = useFeedThemeTab(open, offered !== null);
    useScrollTopOnChange(scrollRef, tab);

    const themes = (
        <div className="flex flex-col gap-5">
            {/* Theme fonts */}
            {hasInvitationThemes && <InvitationFontFaces css={fontFaces} />}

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
                    onSelectAction={onSelect}
                />
            </section>
        </div>
    );

    return (
        <FeedEditSheetFrame
            open={open}
            title={t('theme')}
            // Themes and fonts
            heading={offered && <FeedThemeTabs tab={tab} tabId={tabId} panelId={panelId} onTab={setTab} />}
            scrollRef={scrollRef}
            isDesktop={isDesktop}
            onClose={onClose}
        >
            {offered ? (
                <div role="tabpanel" id={panelId} aria-labelledby={tabId(tab)}>
                    {tab === 'fonts' ? <FontPairingList pairings={offered} labelledBy={tabId('fonts')} /> : themes}
                </div>
            ) : (
                themes
            )}
        </FeedEditSheetFrame>
    );
}
