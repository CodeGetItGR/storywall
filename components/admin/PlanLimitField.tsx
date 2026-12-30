'use client';

import { useTranslations } from 'next-intl';
import { type ChangeEvent, type ReactNode, useId } from 'react';

import { adminInputClass } from '@/components/admin/AdminField';
import type { LimitDraft } from '@/lib/adminPlanLimits';
import { cn } from '@/lib/utils';

const MODES = ['upTo', 'unlimited'] as const;

// "Up to" a number or "Unlimited". One must be picked, and the browser says so when the form is sent without.
export function PlanLimitField({
    label,
    limit,
    min,
    onChangeAction,
    children,
}: {
    label: string;
    limit: LimitDraft;
    // The smallest amount, and the step between two.
    min: number;
    onChangeAction: (next: LimitDraft) => void;
    // Beside the number, such as its unit.
    children?: ReactNode;
}) {
    const t = useTranslations('AdminPage.plans.grid.cell');
    const name = useId();

    function handleModeChange(event: ChangeEvent<HTMLInputElement>) {
        onChangeAction({ limited: event.currentTarget.value === 'upTo', amount: limit.amount });
    }

    function handleAmountChange(event: ChangeEvent<HTMLInputElement>) {
        onChangeAction({ limited: limit.limited, amount: event.currentTarget.value });
    }

    return (
        <fieldset className="min-w-0">
            <legend className="mb-1.5 text-[11px] font-bold tracking-wide text-ink-muted uppercase">{label}</legend>

            {/* Up to or unlimited */}
            <div className="flex gap-1 rounded-lg bg-canvas p-1">
                {MODES.map((mode) => {
                    const picked = limit.limited === (mode === 'upTo');
                    return (
                        <label
                            key={mode}
                            className={cn(
                                'relative flex-1 cursor-pointer rounded-md px-2 py-1.5 text-center text-[12.5px] font-bold transition-colors has-focus-visible:ring-2 has-focus-visible:ring-primary/40',
                                picked ? 'bg-card text-ink shadow-sm' : 'text-ink-faint hover:text-ink-muted',
                            )}
                        >
                            <input
                                type="radio"
                                required
                                name={name}
                                value={mode}
                                checked={picked}
                                onChange={handleModeChange}
                                className="absolute inset-0 cursor-pointer opacity-0"
                            />
                            {t(mode)}
                        </label>
                    );
                })}
            </div>

            {/* Amount */}
            {limit.limited && (
                <div className="mt-2 flex gap-2">
                    <input
                        aria-label={label}
                        type="number"
                        required
                        min={min}
                        step={min}
                        value={limit.amount}
                        onChange={handleAmountChange}
                        className={adminInputClass('font-mono')}
                    />
                    {children}
                </div>
            )}
        </fieldset>
    );
}
