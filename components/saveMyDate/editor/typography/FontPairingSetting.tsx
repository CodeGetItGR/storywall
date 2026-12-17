'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { FontPairingOption } from '@/components/saveMyDate/editor/typography/FontPairingOption';
import type { HostTypography } from '@/hooks/useHostTypography';

export type FontPairings = Pick<HostTypography, 'presets' | 'selectedId' | 'isLoading' | 'preview' | 'fontFaces' | 'choose'>;

const LOADING_ROWS = [0, 1, 2];

type FontPairingSettingProps = { pairings: FontPairings; labelClassName?: string };

// The host's font pairings (KAN-338). Hidden when the event type has none.
export function FontPairingSetting({ pairings, labelClassName = 'font-medium' }: FontPairingSettingProps) {
    const t = useTranslations('InvitationEditor');
    const labelId = useId();
    const { presets, selectedId, isLoading, preview, fontFaces, choose } = pairings;

    if (!isLoading && presets.length === 0) return null;

    return (
        <div className="flex flex-col gap-2">
            {fontFaces && <style>{fontFaces}</style>}

            {/* Label */}
            <span id={labelId} className={labelClassName}>
                {t('themeStyle.fontStyle')}
            </span>

            {/* Pairings */}
            {isLoading ? (
                <div aria-labelledby={labelId} aria-busy="true" className="flex flex-col gap-1.5">
                    {LOADING_ROWS.map((row) => (
                        <div key={row} className="h-18.5 animate-pulse rounded-[10px] bg-(--smd-editor-control)" />
                    ))}
                </div>
            ) : (
                <div role="radiogroup" aria-labelledby={labelId} className="flex flex-col gap-1.5">
                    {presets.map((preset) => (
                        <FontPairingOption key={preset.id} preset={preset} selected={preset.id === selectedId} preview={preview} onChoose={choose} />
                    ))}
                </div>
            )}
        </div>
    );
}
