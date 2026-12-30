import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

// A guest's yes or no.
export function AnswerPill({ children, className, isNo = false }: { children: ReactNode; className?: string; isNo?: boolean }) {
    return (
        <span
            className={cn(
                'mt-[.6cqw] flex h-[9.8cqw] w-fit items-center gap-[4cqw] rounded-full pr-[5.5cqw] pl-[4.5cqw] text-[4.6cqw] leading-none font-medium whitespace-nowrap',
                isNo ? 'bg-[#ffe1e0] text-[#c9252b]' : 'bg-[#e0f1dd] text-[#0f5a22]',
                className,
            )}
        >
            <svg
                aria-hidden="true"
                className="size-[1.05em]"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="2.6"
                viewBox="0 0 24 24"
            >
                <path d={isNo ? 'M4 4l16 16M20 4L4 20' : 'M3 13l6 6L21 5'} />
            </svg>
            {children}
        </span>
    );
}
