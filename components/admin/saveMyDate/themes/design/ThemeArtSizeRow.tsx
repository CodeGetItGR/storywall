'use client';

import { useTranslations } from 'next-intl';
import { type ChangeEvent, useCallback, useId } from 'react';

import { ART_SCALE, type ArtSlot } from '@/lib/invitation/themeAssets';

type ThemeArtSizeRowProps = { slot: ArtSlot; scale: number; onResize: (slot: ArtSlot, scale: number) => void };

const PERCENT = 100;

// How big one of the theme's illustrations draws, from its own size.
export function ThemeArtSizeRow({ slot, scale, onResize }: ThemeArtSizeRowProps) {
    const t = useTranslations('InvitationEditor');
    const id = useId();
    const percent = Math.round(scale * PERCENT);
    const label = t('handles.percent', { value: percent });
    const change = useCallback((event: ChangeEvent<HTMLInputElement>) => onResize(slot, Number(event.target.value) / PERCENT), [onResize, slot]);

    return (
        <div className="flex flex-col gap-1.5">
            {/* Label */}
            <div className="flex items-center justify-between gap-2 text-[13px] leading-tight">
                <label htmlFor={id}>{t(`assets.art.${slot}`)}</label>
                <span className="font-mono text-[12px] text-(--smd-editor-muted)">{label}</span>
            </div>
            {/* Size */}
            <input
                id={id}
                type="range"
                title={t('handles.resize')}
                aria-valuetext={label}
                min={ART_SCALE.min * PERCENT}
                max={ART_SCALE.max * PERCENT}
                step={5}
                value={percent}
                onChange={change}
                className="h-6 w-full cursor-pointer accent-primary"
            />
        </div>
    );
}
