import { cn } from '@/lib/utils';

// One small mortarboard, drawn in white.
function Cap({ className }: { className: string }) {
    return (
        <svg viewBox="0 0 26 18" fill="#fff" className={cn('absolute h-[19px] w-[27px] sm:h-6 sm:w-[34px]', className)}>
            <path d="M0 6 L13 0 L26 6 L13 12 Z" />
            <path d="M6 9 v6 q7 4 14 0 v-6 l-7 3 z" opacity=".85" />
        </svg>
    );
}

type TossedCapsProps = {
    // The top's buttons take its top-right corner: the right cap moves in, clear of them.
    besideActions?: boolean;
};

// Two small caps tossed in the air over the top corners of the graduates' photos. Decoration only.
export function TossedCaps({ besideActions = false }: TossedCapsProps) {
    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[90px] drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]">
            {/* Top left */}
            <Cap className="top-3.5 left-2.5 origin-top-left -rotate-20" />
            {/* Top right */}
            <Cap className={cn('top-[18px] origin-top-left rotate-22', besideActions ? 'right-16' : 'right-5')} />
        </div>
    );
}
