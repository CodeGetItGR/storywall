'use client';

import '@/components/saveMyDate/editor/editor.css';

import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

import { ThemeArtSizeRow } from '@/components/admin/saveMyDate/themes/design/ThemeArtSizeRow';
import { ThemeCardTab } from '@/components/admin/saveMyDate/themes/design/ThemeCardTab';
import { ThemeCoverFrameFields } from '@/components/admin/saveMyDate/themes/design/ThemeCoverFrameFields';
import { InvitationThemeSegmented } from '@/components/admin/saveMyDate/themes/InvitationThemeSegmented';
import { InvitationThemeStatusPill } from '@/components/admin/saveMyDate/themes/InvitationThemeStatusPill';
import { SettingsGroup } from '@/components/saveMyDate/editor/settings/SettingsControls';
import { ThemeAssetLibrary } from '@/components/saveMyDate/editor/themeAssets/ThemeAssetLibrary';
import { ThemeStylePanel } from '@/components/saveMyDate/editor/themeStyle/ThemeStylePanel';
import { ColorSurfaceProvider } from '@/components/ui/color/ColorSurface';
import type { ThemeDesignEdit } from '@/hooks/useThemeDesign';
import type { InvitationThemeStatus } from '@/lib/adminInvitationThemes';
import { themeColors } from '@/lib/invitation/textEditing';
import { ART_SLOTS } from '@/lib/invitation/themeAssets';

const TABS = ['style', 'images', 'card'] as const;
export type ThemeDesignTab = (typeof TABS)[number];

type ThemeDesignPanelProps = { name: string; status: InvitationThemeStatus; edit: ThemeDesignEdit };

// The theme's design beside its sections (one theme editor): its style, images and card, a tab each. The same content
// in the panel on a computer and in the sheet on a phone.
export function ThemeDesignPanel({ name, status, edit }: ThemeDesignPanelProps) {
    const t = useTranslations('AdminPage.invitationThemes.design');
    const [tab, setTab] = useState<ThemeDesignTab>('style');
    const { design, style, assets, share, card, media, resizeArt, coverFrame } = edit;
    const options = TABS.map((value) => ({ value, label: t(`tabs.${value}`) }));
    const ownColors = useMemo(() => themeColors(design), [design]);
    const drawn = ART_SLOTS.flatMap((slot) => (design.art[slot] ? [{ slot, scale: design.art[slot].scale }] : []));

    return (
        <ColorSurfaceProvider surface="light">
            {/* Theme */}
            <div className="flex items-center gap-2 pr-10 lg:pr-0">
                <h2 className="min-w-0 truncate text-base font-bold text-ink">{name}</h2>
                <InvitationThemeStatusPill status={status} />
            </div>

            {/* Tabs */}
            <InvitationThemeSegmented label={t('open')} options={options} value={tab} onChangeAction={setTab} fill />

            {/* Style */}
            {tab === 'style' && <ThemeStylePanel style={style} />}

            {/* Images */}
            {tab === 'images' && (
                <ThemeAssetLibrary
                    assets={assets}
                    design={design}
                    share={share}
                    media={media}
                    extras={{
                        illustrations: drawn.length > 0 && (
                            <SettingsGroup>
                                {drawn.map(({ slot, scale }) => (
                                    <ThemeArtSizeRow key={slot} slot={slot} scale={scale} onResize={resizeArt} />
                                ))}
                            </SettingsGroup>
                        ),
                        frames: coverFrame && design.frames.length > 0 && (
                            <ThemeCoverFrameFields element={coverFrame} frames={design.frames} edit={edit.edit} />
                        ),
                    }}
                />
            )}

            {/* Card */}
            {tab === 'card' && <ThemeCardTab card={card} themeColors={ownColors} media={media} />}
        </ColorSurfaceProvider>
    );
}
