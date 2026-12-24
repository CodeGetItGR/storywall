'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { AssetSlot } from '@/components/saveMyDate/editor/themeAssets/AssetSlot';
import { ThemeColorRow } from '@/components/saveMyDate/editor/themeStyle/ThemeColorRow';
import type { ThemeCardEdit } from '@/hooks/useThemeCard';
import type { MediaResolver } from '@/lib/invitation/render';
import { DEFAULT_CARD_COLOR } from '@/lib/invitation/themeCatalogue';

type ThemeCardTabProps = { card: ThemeCardEdit; themeColors: readonly string[]; media: MediaResolver };

// The theme's card in the hosts' picker: its image, and the colour behind it.
export function ThemeCardTab({ card: { card, isBusy, hasFailed, setImage, setColor, resetColor }, themeColors, media }: ThemeCardTabProps) {
    const t = useTranslations('AdminPage.invitationThemes.design');
    const pick = useCallback((file: File | null) => void setImage(file), [setImage]);

    return (
        <div className="flex flex-col gap-5">
            {/* Card image */}
            <AssetSlot label={t('cardImage')} src={card.imageId ? media(card.imageId) : undefined} onFile={pick} isBusy={isBusy} hasFailed={hasFailed} />

            {/* Card colour */}
            <ThemeColorRow
                label={t('cardColor')}
                value={card.color ?? DEFAULT_CARD_COLOR}
                themeColors={themeColors}
                onChange={setColor}
                onReset={card.color ? resetColor : undefined}
            />
        </div>
    );
}
