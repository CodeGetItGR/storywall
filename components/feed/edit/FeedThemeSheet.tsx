'use client';

import { useTranslations } from 'next-intl';
import { useId, useRef } from 'react';

import { FeedEditSheetFrame } from '@/components/feed/edit/FeedEditSheetFrame';
import { FeedSolidColors } from '@/components/feed/edit/FeedSolidColors';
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
    solidDisabled: boolean;
    previewTitle: string | undefined;
    solidColor: string | undefined;
    // The host's font pairings (KAN-338), on their own tab; null without a Save my date design.
    pairings?: FontPairings | null;
    onSelect: (choice: string | null) => void;
    onSolidColor: (color: string) => void;
    onClose: () => void;
};

// Edit mode's Theme sheet (mockup 2026-11-24): one solid colour, then every theme the feed can wear ("No theme" at
// least). With a Save my date design on, its font pairings are the sheet's second tab (owner 2026-12-27: between the
// cards they split the grid and moved with every pick). Picks are held until Save; while Save runs or a theme loads,
// the cards and the colours wait.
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
    onSelect,
    onSolidColor,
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
