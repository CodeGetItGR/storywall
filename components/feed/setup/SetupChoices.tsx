'use client';

import { type MouseEvent, type ReactNode, useCallback } from 'react';

import { useRadioGroupKeys } from '@/hooks/useRadioGroupKeys';

type SetupChoicesProps<T extends string> = {
    label: string;
    choices: { value: T; label: ReactNode; disabled?: boolean }[];
    value: T | null;
    onPick: (value: T) => void;
};

// The answers of a question with a few short ones. One stop for Tab; the arrows go through those that can be picked.
export function SetupChoices<T extends string>({ label, choices, value, onPick }: SetupChoicesProps<T>) {
    const open = choices.flatMap((choice) => (choice.disabled ? [] : [choice.value]));
    const stop = value !== null && open.includes(value) ? value : (open[0] ?? null);
    const onKeyDown = useRadioGroupKeys(open, stop, (id) => onPick(id as T));
    const pick = useCallback((event: MouseEvent<HTMLButtonElement>) => onPick(event.currentTarget.dataset.radioId as T), [onPick]);

    return (
        <div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className="flex flex-wrap gap-2">
            {choices.map((choice) => (
                <button
                    key={choice.value}
                    type="button"
                    role="radio"
                    data-radio-id={choice.value}
                    aria-checked={choice.value === value}
                    tabIndex={choice.value === stop ? 0 : -1}
                    disabled={choice.disabled}
                    onClick={pick}
                    className="min-h-11 max-w-full rounded-full border-[1.5px] border-[#e4dfda] bg-white px-4 py-2 text-start text-[15px] leading-tight font-medium text-ink focus-ring transition-[background-color,border-color,transform] duration-150 enabled:hover:bg-[#f6f4f3] enabled:active:scale-[0.97] disabled:opacity-50 aria-checked:border-ink aria-checked:bg-[#fff0ec] motion-reduce:transition-none"
                >
                    {choice.label}
                </button>
            ))}
        </div>
    );
}
