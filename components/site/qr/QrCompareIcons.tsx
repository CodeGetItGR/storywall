import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export type QrCompareRow = 'uploads' | 'noApp' | 'quality' | 'online' | 'invitation' | 'rsvp' | 'feed' | 'wishbook';

const GREEN = '[--k:#1fa58c] [--k2:#7bdcb9]';
const BLUE = '[--k:#4a86e8] [--k2:#8fc0f5]';
const ORANGE = '[--k:#f08030] [--k2:#ffc163]';
const VIOLET = '[--k:#7455d9] [--k2:#b09af5]';
const PINK = '[--k:#e8557f] [--k2:#ff9f94]';

const ICONS: Record<QrCompareRow, { colors: string; drawing: ReactNode }> = {
    uploads: {
        colors: GREEN,
        drawing: (
            <>
                <rect height="8.5" rx="2" width="8.5" x="5" y="5" />
                <rect height="8.5" rx="2" width="8.5" x="18.5" y="5" />
                <rect height="8.5" rx="2" width="8.5" x="5" y="18.5" />
                <path d="M18.5 18.5h4v4M27 18.5v.1M18.5 27h.1M23.5 27H27v-3.5" />
            </>
        ),
    },
    noApp: {
        colors: BLUE,
        drawing: (
            <>
                <rect height="25" rx="3.5" width="14" x="9" y="3.5" />
                <path d="M13 16.5l2.3 2.3 4-4.5" />
            </>
        ),
    },
    quality: {
        colors: ORANGE,
        drawing: (
            <>
                <rect height="19" rx="5" width="24" x="4" y="7" />
                <path d="M5 22l6.5-6 5 4.5 4-3.5 6.5 5.5" />
                <circle cx="20.5" cy="12.5" r="1.8" />
            </>
        ),
    },
    online: {
        colors: VIOLET,
        drawing: (
            <>
                <circle cx="16" cy="16" r="11.5" />
                <path d="M16 9.5V16l4.5 3" />
            </>
        ),
    },
    invitation: {
        colors: PINK,
        drawing: (
            <>
                <rect height="17.5" rx="4" width="24" x="4" y="7.5" />
                <path d="M5 10.5l11 8 11-8" />
            </>
        ),
    },
    rsvp: {
        colors: GREEN,
        drawing: (
            <>
                <circle cx="12.5" cy="10.5" r="5" />
                <path d="M3.5 27c0-5.5 4-8.5 9-8.5 2 0 3.8.5 5.3 1.4M19.5 24l3 3 6-6.5" />
            </>
        ),
    },
    feed: {
        colors: ORANGE,
        drawing: (
            <>
                <path d="M5 8.5a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H14l-6 5.5v-5.7a4 4 0 0 1-3-3.8z" />
                <path d="M16 17.5c-3-2.2-4.3-3.6-4.3-5.2a2.2 2.2 0 0 1 4.3-.8 2.2 2.2 0 0 1 4.3.8c0 1.6-1.3 3-4.3 5.2z" />
            </>
        ),
    },
    wishbook: {
        colors: VIOLET,
        drawing: <path d="M16 8.5C13 6 9 5.5 4 5.5V25c5 0 9 .5 12 3 3-2.5 7-3 12-3V5.5c-5 0-9 .5-12 3zM16 8.5V28" />,
    },
};

export function QrCompareIcon({ row }: { row: QrCompareRow }) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                'mr-2 inline-grid size-8 place-items-center rounded-[11px] bg-[linear-gradient(140deg,var(--k2),var(--k))] align-middle shadow-[0_10px_16px_-10px_var(--k)] min-[901px]:mr-4 min-[901px]:size-10.5 min-[901px]:rounded-[14px]',
                ICONS[row].colors,
            )}
        >
            <svg
                className="size-4.75 fill-none stroke-white stroke-[2.3] [stroke-linecap:round] [stroke-linejoin:round] min-[901px]:size-6.25"
                viewBox="0 0 32 32"
            >
                {ICONS[row].drawing}
            </svg>
        </span>
    );
}
