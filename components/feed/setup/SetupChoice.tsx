'use client';

import { type ReactNode, useCallback } from 'react';

type SetupChoiceProps<T extends string> = { value: T; checked: boolean; disabled?: boolean; onPick: (value: T) => void; children: ReactNode };

// One answer of a question with a few short ones, inside a radiogroup.
export function SetupChoice<T extends string>({ value, checked, disabled = false, onPick, children }: SetupChoiceProps<T>) {
    const pick = useCallback(() => onPick(value), [onPick, value]);
    return (
        <button
            type="button"
            role="radio"
            aria-checked={checked}
            disabled={disabled}
            onClick={pick}
            className="min-h-11 max-w-full rounded-full border-[1.5px] border-[#e4dfda] bg-white px-4 py-2 text-start text-[15px] leading-tight font-medium text-ink focus-ring transition-[background-color,border-color,transform] duration-150 enabled:hover:bg-[#f6f4f3] enabled:active:scale-[0.97] disabled:opacity-50 aria-checked:border-ink aria-checked:bg-[#fff0ec] motion-reduce:transition-none"
        >
            {children}
        </button>
    );
}
