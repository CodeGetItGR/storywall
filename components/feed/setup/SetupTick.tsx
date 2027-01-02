import { Check } from 'lucide-react';

import { cn } from '@/lib/utils';

// The tick of a picked text, row or tile. Its button says whether it is picked (aria-checked), so this only draws it.
// square: a box beside a question, rather than a choice among several.
export function SetupTick({ checked, square = false, className }: { checked: boolean; square?: boolean; className?: string }) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                'grid size-6 shrink-0 place-items-center border-[1.5px]',
                square ? 'rounded-[7px]' : 'rounded-full',
                checked ? 'border-ink bg-ink text-white' : 'border-[#cfc7c0]',
                className,
            )}
        >
            {checked && <Check className="size-3.5" strokeWidth={3.5} />}
        </span>
    );
}
