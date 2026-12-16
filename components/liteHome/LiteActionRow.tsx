'use client';

import type { ReactNode } from 'react';

// One of a lite home's actions as a full-width row on phones: the drawn icon, then its label on one line.
export function LiteActionRow({ icon, label, onClick }: { icon: ReactNode; label: string; onClick?: () => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex w-full items-center gap-3 rounded-2xl bg-card p-2 pr-4 text-left shadow-[0_8px_22px_rgba(36,31,26,0.08)] ring-1 ring-ink/5 transition-transform outline-none focus-visible:ring-2 focus-visible:ring-ink/40 active:scale-[0.99]"
        >
            {icon}
            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink">{label}</span>
        </button>
    );
}
