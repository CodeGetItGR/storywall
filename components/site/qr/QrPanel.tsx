import type { ReactNode } from 'react';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { cn } from '@/lib/utils';

type QrPanelProps = { children: ReactNode; number: 1 | 2; text: ReactNode; title: string };

const LOOKS = {
    1: 'bg-[linear-gradient(120deg,#ffece6_0%,#fff5e2_100%)] [--c1:#ff7480] [--c2:#ffab57]',
    2: 'bg-[linear-gradient(120deg,#eee8ff_0%,#e6f3ff_100%)] [--c1:#7a5fe0] [--c2:#a98bf5]',
};

// One of the two ways to collect photos: a coloured panel with its number and name on the top edge.
export function QrPanel({ children, number, text, title }: QrPanelProps) {
    return (
        <div
            className={cn(
                'relative mx-1.5 rounded-[28px] px-1.5 pt-11 pb-8.5 min-[901px]:mx-0 min-[901px]:rounded-[36px] min-[901px]:px-8.5 min-[901px]:pt-18.5 min-[901px]:pb-11.5',
                LOOKS[number],
            )}
        >
            {/* Name */}
            <h3
                className={cn(
                    SITE_SERIF,
                    'absolute top-0 left-1/2 flex -translate-1/2 items-center gap-2.75 rounded-full bg-[linear-gradient(100deg,var(--c1),var(--c2))] py-1.5 pr-5.5 pl-1.5 text-[25px] leading-[1.1] font-normal whitespace-nowrap text-white shadow-[0_18px_30px_-16px_var(--c1)] min-[901px]:gap-4 min-[901px]:py-2.25 min-[901px]:pr-8.5 min-[901px]:pl-2.25 min-[901px]:text-[36px]',
                )}
            >
                <span
                    aria-hidden="true"
                    className="grid size-10.5 flex-none place-items-center rounded-full bg-white text-[25px] leading-none text-(--c1) min-[901px]:size-14.5 min-[901px]:text-[34px]"
                >
                    {number}
                </span>
                {title}
            </h3>
            <p className="mb-4 px-2.5 text-center text-[16.5px] leading-[1.35] text-balance text-[#444] min-[901px]:mb-8.5 min-[901px]:px-0 min-[901px]:text-[20px] min-[901px]:leading-[1.4] [&>b]:font-bold [&>b]:text-(--c1)">
                {text}
            </p>
            {/* Scene */}
            {children}
        </div>
    );
}
