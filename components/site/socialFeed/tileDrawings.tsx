import type { ReactNode } from 'react';

import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';

// The white drawings inside the coloured tiles, on a 32 by 32 field.
export const TILE_DRAWINGS = {
    posts: (
        <>
            <rect x="9" y="4" width="19" height="19" rx="5" />
            <FeedLoop as="g" play="PHOTO_NUDGE">
                <g>
                    <rect x="4" y="9" width="19" height="19" rx="5" fill="var(--k)" />
                    <circle cx="10" cy="15" r="1.8" />
                    <path d="M4.5 25l5.5-5 4 3.5 3.5-3.5 5 4.5" />
                </g>
            </FeedLoop>
        </>
    ),
    stories: (
        <>
            <FeedLoop as="g" play="RING_TURN">
                <circle cx="16" cy="16" r="12.5" strokeDasharray="15.6 4.035" />
            </FeedLoop>
            <FeedLoop as="g" play="PLAY_PULSE">
                <path d="M13.2 11.2v9.6l8-4.8z" fill="#fff" />
            </FeedLoop>
        </>
    ),
    reactions: (
        <>
            <FeedLoop as="g" play="HEART_BEAT">
                <path d="M16 26.5S4.5 19.8 4.5 12.2A6.2 6.2 0 0 1 16 8.9a6.2 6.2 0 0 1 11.5 3.3c0 7.6-11.5 14.3-11.5 14.3z" fill="#fff" />
            </FeedLoop>
        </>
    ),
    comments: (
        <>
            <path d="M27.5 15.2c0 5.6-5.2 10.1-11.5 10.1-1.7 0-3.3-.3-4.7-.9L5 26.5l1.7-4.9a9.3 9.3 0 0 1-2.2-6.4C4.5 9.6 9.7 5 16 5s11.5 4.6 11.5 10.2z" />
            <FeedLoop as="g" play={['typingDot', 0]}>
                <circle cx="11" cy="15.3" r="1.7" fill="#fff" stroke="none" />
            </FeedLoop>
            <FeedLoop as="g" play={['typingDot', 1]}>
                <circle cx="16" cy="15.3" r="1.7" fill="#fff" stroke="none" />
            </FeedLoop>
            <FeedLoop as="g" play={['typingDot', 2]}>
                <circle cx="21" cy="15.3" r="1.7" fill="#fff" stroke="none" />
            </FeedLoop>
        </>
    ),
    private: (
        <>
            <FeedLoop as="g" play="SHACKLE_CLICK">
                <path d="M10.5 14.5v-4a5.5 5.5 0 0 1 11 0v4" />
            </FeedLoop>
            <rect x="6.5" y="14.5" width="19" height="13" rx="4" fill="#fff" />
        </>
    ),
    repost: (
        <>
            <FeedLoop as="g" play="REPOST_TURN">
                <g>
                    <path d="M7 14.5v-1.5a5 5 0 0 1 5-5h13M21 4l4 4-4 4M25 17.5V19a5 5 0 0 1-5 5H7M11 28l-4-4 4-4" />
                </g>
            </FeedLoop>
        </>
    ),
    scan: (
        <>
            <rect x="5" y="5" width="8.5" height="8.5" rx="2" />
            <rect x="18.5" y="5" width="8.5" height="8.5" rx="2" />
            <rect x="5" y="18.5" width="8.5" height="8.5" rx="2" />
            <path d="M18.5 18.5h4v4M27 18.5v.1M18.5 27h.1M23.5 27H27v-3.5" />
            <FeedLoop as="g" play="SCAN_LINE">
                <path d="M2 16h28" />
            </FeedLoop>
        </>
    ),
    upload: (
        <>
            <path d="M5.5 20v3.5a4 4 0 0 0 4 4h13a4 4 0 0 0 4-4V20" />
            <FeedLoop as="g" play="UPLOAD_ARROW">
                <path d="M16 20.5V5.5M10 11l6-6 6 6" />
            </FeedLoop>
        </>
    ),
    album: (
        <>
            <FeedLoop as="g" play={['tile', 0]}>
                <rect x="5" y="5" width="9.5" height="9.5" rx="2.5" />
            </FeedLoop>
            <FeedLoop as="g" play={['tile', 1]}>
                <rect x="17.5" y="5" width="9.5" height="9.5" rx="2.5" />
            </FeedLoop>
            <FeedLoop as="g" play={['tile', 2]}>
                <rect x="5" y="17.5" width="9.5" height="9.5" rx="2.5" />
            </FeedLoop>
            <FeedLoop as="g" play={['tile', 3]}>
                <rect x="17.5" y="17.5" width="9.5" height="9.5" rx="2.5" />
            </FeedLoop>
        </>
    ),
    wishbook: (
        <>
            <path d="M16 9.5C13 7 9 6.5 4.5 7v17.5c4.5-.5 8.5 0 11.5 2.5 3-2.5 7-3 11.5-2.5V7C23 6.5 19 7 16 9.5z" />
            <FeedLoop as="g" play="DOWNLOAD_ARROW">
                <path d="M16 12.5v8M12.8 17.5l3.2 3.2 3.2-3.2" />
            </FeedLoop>
        </>
    ),
    coming: (
        <>
            <circle cx="16" cy="16" r="11.5" />
        </>
    ),
    plusOnes: (
        <>
            <circle cx="12" cy="10.5" r="4.5" />
            <path d="M3.5 27c0-5.5 3.8-8.5 8.5-8.5s8.5 3 8.5 8.5" />
            <FeedLoop as="g" play="CHILD_HOP">
                <g>
                    <circle cx="24" cy="15" r="3" />
                    <path d="M22.5 21.5c3.5-.8 6 1.5 6 5.5" />
                </g>
            </FeedLoop>
        </>
    ),
    reports: (
        <>
            <path d="M9 12V4.5h14V12" />
            <rect x="4" y="12" width="24" height="11" rx="3" />
            <FeedLoop as="g" play="PAPER_FEED">
                <path d="M9.5 19h13v8.5h-13z" fill="var(--k)" />
            </FeedLoop>
        </>
    ),
    coHost: (
        <>
            <circle cx="12" cy="10.5" r="4.5" />
            <path d="M3.5 27c0-5.5 3.8-8.5 8.5-8.5 2.6 0 4.9.9 6.5 2.6M24 17v9M19.5 21.5h9" />
        </>
    ),
    remove: (
        <>
            <circle cx="12" cy="10.5" r="4.5" />
            <path d="M3.5 27c0-5.5 3.8-8.5 8.5-8.5 2.6 0 4.9.9 6.5 2.6M21 18.5l6 6M27 18.5l-6 6" />
        </>
    ),
    members: (
        <>
            <path d="M10.5 14.5v-4a5.5 5.5 0 0 1 11 0v4" />
            <rect x="6.5" y="14.5" width="19" height="13" rx="4" />
        </>
    ),
    reply: (
        <>
            <path d="M27.5 14.5V24a3 3 0 0 1-3 3h-17a3 3 0 0 1-3-3v-9.5" />
            <path d="M4.5 14.5L16 5l11.5 9.5L16 21.5z" />
        </>
    ),
} satisfies Record<string, ReactNode>;
