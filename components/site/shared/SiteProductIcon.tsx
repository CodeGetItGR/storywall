import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

const HEART = 'c0 2-3 3.7-3 3.7z';

// The boards' drawings, by product link key.
const DRAWINGS: Record<string, ReactNode> = {
    invitation: (
        <>
            <rect height="14" rx="2" width="18" x="3" y="5" />
            <path d="M3 7l9 6 9-6" />
        </>
    ),
    socialFeed: (
        <>
            <path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H10l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
            <path d={`M12 13.5s-3-1.7-3-3.7a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8${HEART}`} />
        </>
    ),
    qr: (
        <>
            <rect height="7" rx="1.5" width="7" x="3" y="3" />
            <rect height="7" rx="1.5" width="7" x="14" y="3" />
            <rect height="7" rx="1.5" width="7" x="3" y="14" />
            <path d="M14 14h3v3M21 14v.01M14 21h.01M17.5 21H21v-3.5" />
        </>
    ),
    wishbook: (
        <>
            <path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z" />
            <path d="M4 20a2 2 0 0 0 2 1h13v-3" />
            <path d={`M11.5 13.5s-3-1.7-3-3.7a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8${HEART}`} />
        </>
    ),
};

// A product's line drawing in its coloured circle. The product's name always stands next to it.
export function SiteProductIcon({ className, product }: { className?: string; product: string }) {
    const isGold = product === 'wishbook';

    return (
        <span
            aria-hidden="true"
            className={cn(
                'grid size-7.5 shrink-0 place-items-center rounded-full',
                isGold ? 'bg-[#fff4dc] text-[#c98a12]' : 'bg-[#fdeee9] text-[#e8615f]',
                className,
            )}
        >
            <svg
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                viewBox="0 0 24 24"
            >
                {DRAWINGS[product]}
            </svg>
        </span>
    );
}
