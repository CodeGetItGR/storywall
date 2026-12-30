import { useId } from 'react';

import { cn } from '@/lib/utils';

// The green tick of a list of features.
export function SiteCheck({ className }: { className?: string }) {
    const gradientId = useId();

    return (
        <svg aria-hidden="true" className={cn('h-4 w-4.25 shrink-0', className)} viewBox="0 0 26 24">
            <defs>
                <linearGradient id={gradientId} x1="0" x2="1" y1="1" y2="0">
                    <stop offset="0" stopColor="#2fbf71" />
                    <stop offset="1" stopColor="#8fe05a" />
                </linearGradient>
            </defs>
            <path
                d="M2 13.5l6.5 7L24 2.5"
                fill="none"
                stroke={`url(#${gradientId})`}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="3.2"
            />
        </svg>
    );
}
