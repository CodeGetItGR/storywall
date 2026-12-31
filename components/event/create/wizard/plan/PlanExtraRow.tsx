import { Check } from 'lucide-react';
import Image from 'next/image';

import type { PlanExtraRowView } from '@/hooks/useCreateEventPlanExtras';
import type { PricedExtraId } from '@/lib/invitationExtras';
import { cn } from '@/lib/utils';

// One extra that costs more: a tick, its name and what it adds. One that comes with another is ticked and stays so.
export function PlanExtraRow({ row, onToggle }: { row: PlanExtraRowView; onToggle: (id: PricedExtraId) => void }) {
    function handleClick() {
        if (!row.isLocked) onToggle(row.id);
    }

    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={row.checked}
            aria-disabled={row.isLocked || undefined}
            aria-label={`${row.name}, ${row.tag}`}
            onClick={handleClick}
            className={cn(
                'flex min-h-14 w-full items-center gap-3 rounded-[18px] px-3 py-2.5 text-left text-ink focus-ring',
                row.checked && !row.isLocked ? 'border-2 border-ink' : 'border-[1.5px] border-[#e4d3c0]',
                row.isLocked && 'cursor-default bg-[#f6f1ec]',
            )}
        >
            {/* Tick */}
            <span
                aria-hidden="true"
                className={cn('flex size-6 shrink-0 items-center justify-center rounded-lg', row.checked ? 'bg-ink' : 'border-2 border-[#cdb9a4]')}
            >
                {row.checked && <Check className="size-3.5 text-white" strokeWidth={3.2} />}
            </span>
            {/* Extra */}
            <Image src={row.icon} alt={row.name} width={26} height={26} className="size-6.5 shrink-0" unoptimized />
            {/* Name and price: under each other where both don't fit */}
            <span className="flex min-w-0 grow items-center justify-between gap-x-3 max-[359px]:flex-col max-[359px]:items-start">
                <span className="min-w-0 text-[15px] leading-tight font-bold">{row.name}</span>
                <span className={cn('shrink-0', row.isLocked ? 'text-[13px] text-[#6f6257]' : 'text-[15px] font-bold')}>{row.tag}</span>
            </span>
        </button>
    );
}
