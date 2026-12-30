import type { ReactNode } from 'react';

import type { EventActionIcon, EventPointIcon, EventShape } from '@/lib/site/socialFeed/eventSamples';

// The small line drawings of the events, on a 24 by 24 field.
export const POINT_DRAWINGS: Record<EventPointIcon, ReactNode> = {
    story: (
        <>
            <circle cx="12" cy="12" r="9" strokeDasharray="11 3.14" />
            <path d="M10 8.5v7l5.5-3.5z" />
        </>
    ),
    comment: (
        <>
            <path d="M20.5 11.5a8.3 8.3 0 0 1-12 7.4L4 20l1.3-4.2a8.3 8.3 0 1 1 15.2-4.3z" />
            <path d="M8.5 10.5h7M8.5 13.8h4.5" />
        </>
    ),
    qr: (
        <>
            <rect height="6.5" rx="1.5" width="6.5" x="4" y="4" />
            <rect height="6.5" rx="1.5" width="6.5" x="13.5" y="4" />
            <rect height="6.5" rx="1.5" width="6.5" x="4" y="13.5" />
            <path d="M13.5 13.5h3v3M20 13.5v.1M13.5 20h.1M17 20h3v-2.5" />
        </>
    ),
    heart: <path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z" />,
    photo: (
        <>
            <rect height="15" rx="3.5" width="17" x="3.5" y="4.5" />
            <circle cx="9" cy="10" r="1.5" />
            <path d="M4 17l5-4 3.5 2.8L15.5 13l5 4" />
        </>
    ),
    lock: (
        <>
            <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
            <rect height="10" rx="3" width="14" x="5" y="10.5" />
        </>
    ),
};

export const ACTION_DRAWINGS: Record<EventActionIcon | 'calendar' | 'place', ReactNode> = {
    church: <path d="M12 2.5v5M10 4.5h4M4.5 12.5L12 7.5l7.5 5V20h-5v-3a2.5 2.5 0 0 0-5 0v3h-5z" />,
    drink: (
        <>
            <path d="M5 6.5h14l-7 7.5zM12 14v6M8.5 20.5h7M15 6l2.5-3" />
            <circle cx="18" cy="5" r="1.8" />
        </>
    ),
    gift: (
        <>
            <rect height="4" rx="1" width="16" x="4" y="9" />
            <path d="M5.5 13v7h13v-7M12 9v11M12 9c-5 0-5-5-2.5-5S12 9 12 9c0 0 0-5 2.5-5S17 9 12 9" />
        </>
    ),
    calendar: (
        <>
            <rect height="15.5" rx="3" width="17" x="3.5" y="5" />
            <path d="M3.5 10h17M8 2.5V7M16 2.5V7" />
        </>
    ),
    place: (
        <>
            <path d="M12 21.5c-4-4-7-7.5-7-11.5a7 7 0 0 1 14 0c0 4-3 7.5-7 11.5z" />
            <circle cx="12" cy="10" r="2.5" />
        </>
    ),
};

export const SHAPE_DRAWINGS: Record<EventShape, ReactNode> = {
    petal: <ellipse cx="12" cy="12" rx="6" ry="10" />,
    confetti: <rect height="18" rx="2.5" width="11" x="6" y="3" />,
    balloon: (
        <>
            <path d="M12 1.5c5 0 8 3.6 8 8 0 4.8-4 9-8 9s-8-4.2-8-9c0-4.4 3-8 8-8z" />
            <path d="M12 18.5c1.5 2-1.5 3 0 5" fill="none" stroke="currentColor" />
        </>
    ),
    heart: <path d="M12 21s-9-5.5-9-12a5 5 0 0 1 9-2.8A5 5 0 0 1 21 9c0 6.5-9 12-9 12z" />,
};

type LineDrawingProps = { children: ReactNode; className: string; stroke: string; strokeWidth: string };

export function LineDrawing({ children, ...props }: LineDrawingProps) {
    return (
        <svg aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" {...props}>
            {children}
        </svg>
    );
}
