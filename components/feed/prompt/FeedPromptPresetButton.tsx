'use client';

import { useCallback } from 'react';

type FeedPromptPresetButtonProps = { text: string; onPick: (text: string) => void };

// One ready-made photo prompt (KAN-344): a tap puts it in the text box.
export function FeedPromptPresetButton({ text, onPick }: FeedPromptPresetButtonProps) {
    const pick = useCallback(() => onPick(text), [onPick, text]);

    return (
        <button type="button" onClick={pick} className="min-h-11 rounded-xl px-3 py-2 text-left text-[15px] leading-snug text-ink hover:bg-surface-muted focus-ring">
            {text}
        </button>
    );
}
