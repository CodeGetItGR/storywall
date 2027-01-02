import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

// The boards' line drawings.
const DRAWINGS = {
    bed: (
        <>
            <path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5" />
            <circle cx="7" cy="11" r="2" />
        </>
    ),
    calendar: (
        <>
            <rect height="15" rx="2" width="16" x="4" y="5" />
            <path d="M4 9h16M8 3v4M16 3v4M12 12v5M9.5 14.5h5" />
        </>
    ),
    chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
    clock: (
        <>
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l3 2M9 2h6" />
        </>
    ),
    gift: (
        <>
            <rect height="12" rx="1.5" width="18" x="3" y="9" />
            <path d="M2 9h20v-3H2zM12 6v15M12 6c-2-4-6-4-6-1s6 1 6 1c2-4 6-4 6-1s-6 1-6 1" />
        </>
    ),
    heart: <path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z" />,
    link: <path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1" />,
    look: (
        <>
            <path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2.5-1.5H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3z" />
            <circle cx="7.5" cy="11" r="1" />
            <circle cx="11" cy="7" r="1" />
            <circle cx="16" cy="8" r="1" />
        </>
    ),
    map: <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14" />,
    ok: (
        <>
            <circle cx="12" cy="12" r="9" />
            <path d="M8 12l3 3 5-6" />
        </>
    ),
    phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
    photo: (
        <>
            <rect height="14" rx="2" width="18" x="3" y="5" />
            <circle cx="9" cy="10" r="1.6" />
            <path d="M21 16l-5-5-8 8" />
        </>
    ),
    printer: (
        <>
            <path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" />
            <rect height="7" rx="1" width="10" x="7" y="14" />
        </>
    ),
    question: (
        <>
            <circle cx="12" cy="12" r="9" />
            <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01" />
        </>
    ),
    refresh: <path d="M4 12a8 8 0 0 1 14-5M20 12a8 8 0 0 1-14 5M18 3v4h-4M6 21v-4h4" />,
    shirt: <path d="M8 3l4 3 4-3 5 4-3 3-2-1v11H8V9l-2 1-3-3z" />,
} satisfies Record<string, ReactNode>;

export type FeatureIconName = keyof typeof DRAWINGS;

export function FeatureIcon({ className, name }: { className?: string; name: FeatureIconName }) {
    return (
        <svg
            aria-hidden="true"
            className={cn('fill-none stroke-current stroke-[1.8]', className)}
            strokeLinecap="round"
            strokeLinejoin="round"
            viewBox="0 0 24 24"
        >
            {DRAWINGS[name]}
        </svg>
    );
}
