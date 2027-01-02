'use client';

import { Check } from 'lucide-react';
import { useCallback } from 'react';

import type { TypographyPresetOption } from '@/lib/invitation/themeEditing';
import { cn } from '@/lib/utils';

type FontPairingOptionProps = {
    preset: TypographyPresetOption;
    selected: boolean;
    // The invitation's own title and date; the pairing's name stands in for a missing title.
    preview: { title: string | null; body: string | null };
    onChoose: (presetId: string) => void;
};

// One font pairing: its name, then the invitation's title in the title font and its date in the body font.
export function FontPairingOption({ preset, selected, preview, onChoose }: FontPairingOptionProps) {
    const choose = useCallback(() => onChoose(preset.id), [onChoose, preset.id]);

    return (
        <button
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={preset.name}
            onClick={choose}
            className={cn(
                'flex w-full min-w-0 flex-col items-start gap-1 rounded-[10px] bg-(--smd-editor-control) px-3 py-2.5 text-left transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
                selected && 'ring-2 ring-(--smd-editor-accent)',
            )}
        >
            {/* Name */}
            <span className="flex w-full items-center justify-between gap-2">
                <span className="truncate text-[10px] tracking-[0.12em] text-(--smd-editor-muted) uppercase">{preset.name}</span>
                {selected && <Check className="h-3.5 w-3.5 shrink-0 text-(--smd-editor-accent)" aria-hidden="true" />}
            </span>

            {/* Title, in the title font */}
            <span className="max-w-full truncate text-xl leading-tight text-(--smd-editor-strong)" style={{ fontFamily: preset.titleFont }}>
                {preview.title ?? preset.name}
            </span>

            {/* Date, in the body font */}
            {preview.body && (
                <span className="max-w-full truncate text-[13px] text-(--smd-editor-text)" style={{ fontFamily: preset.bodyFont }}>
                    {preview.body}
                </span>
            )}
        </button>
    );
}
