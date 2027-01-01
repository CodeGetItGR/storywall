'use client';

import type { ChangeEvent, InputHTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/utils';

// A number typed by hand, with its unit inside the field.
export function PriceFieldInput({
    label,
    unit,
    isWrong,
    onValueAction,
    ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> & {
    label: string;
    unit: ReactNode;
    isWrong: boolean;
    onValueAction: (value: string) => void;
}) {
    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        onValueAction(event.target.value);
    }

    return (
        <span
            className={cn(
                'flex items-center rounded-md border bg-card focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15',
                isWrong ? 'border-status-danger' : 'border-line-strong',
            )}
        >
            <input
                {...input}
                type="text"
                autoComplete="off"
                aria-label={label}
                aria-invalid={isWrong || undefined}
                onChange={handleChange}
                className="min-h-10 w-full min-w-0 bg-transparent pr-1 pl-2.5 font-mono text-sm text-ink tabular-nums outline-none sm:pl-3"
            />
            <span aria-hidden="true" className="pr-2 text-[13px] whitespace-nowrap text-ink-faint sm:pr-3">
                {unit}
            </span>
        </span>
    );
}
