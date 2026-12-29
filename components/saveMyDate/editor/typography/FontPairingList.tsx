'use client';

import { FontPairingOption } from '@/components/saveMyDate/editor/typography/FontPairingOption';
import type { HostTypography } from '@/hooks/useHostTypography';

export type FontPairings = Pick<HostTypography, 'presets' | 'selectedId' | 'isLoading' | 'preview' | 'fontFaces' | 'choose'>;

const LOADING_ROWS = [0, 1, 2];

type FontPairingListProps = { pairings: FontPairings; labelledBy: string };

// The font pairings to pick from, each drawn in its own fonts (KAN-338).
export function FontPairingList({ pairings, labelledBy }: FontPairingListProps) {
    const { presets, selectedId, isLoading, preview, fontFaces, choose } = pairings;

    if (isLoading) {
        return (
            <div aria-labelledby={labelledBy} aria-busy="true" className="flex flex-col gap-1.5">
                {LOADING_ROWS.map((row) => (
                    <div key={row} className="h-18.5 animate-pulse rounded-[10px] bg-(--smd-editor-control)" />
                ))}
            </div>
        );
    }

    return (
        <div role="radiogroup" aria-labelledby={labelledBy} className="flex flex-col gap-1.5">
            {fontFaces && <style>{fontFaces}</style>}
            {presets.map((preset) => (
                <FontPairingOption key={preset.id} preset={preset} selected={preset.id === selectedId} preview={preview} onChoose={choose} />
            ))}
        </div>
    );
}
