'use client';

import { Fragment, type ReactNode } from 'react';

import { useSiteSelection } from '@/hooks/useSiteSelection';
import type { SiteAddons } from '@/lib/site/prices';
import { cn } from '@/lib/utils';

// How many cards stand side by side on a computer, and where the signs between them go.
const LAYOUTS: Record<number, { columns: string; signs: string[] }> = {
    1: { columns: 'min-[901px]:mx-auto min-[901px]:max-w-120', signs: [] },
    2: { columns: 'min-[901px]:grid-cols-2', signs: ['min-[901px]:left-[calc(50%-17px)]'] },
    3: {
        columns: 'min-[901px]:grid-cols-3',
        signs: ['min-[901px]:left-[calc((100%-40px)/3-7px)]', 'min-[901px]:left-[calc((100%-40px)*2/3+13px)]'],
    },
};

// What the picked event type can add to an invitation, with a plus between the cards.
export function ExtraCards({ items }: { items: { card: ReactNode; product: keyof SiteAddons }[] }) {
    const { isOffered } = useSiteSelection();
    const shown = items.filter(({ product }) => isOffered(product));
    if (shown.length === 0) return null;
    const { columns, signs } = LAYOUTS[shown.length];

    return (
        <div className={cn('relative mt-11 grid gap-5 text-left', columns)}>
            {shown.map(({ card, product }, index) => (
                <Fragment key={product}>
                    {index > 0 && (
                        <span
                            aria-hidden="true"
                            className={cn(
                                'relative z-2 -my-6.75 grid size-8.5 place-items-center justify-self-center rounded-full bg-[linear-gradient(135deg,#f26c6e,#ffb347)] text-[24px] leading-none text-white shadow-[0_0_0_5px_#fff] min-[901px]:absolute min-[901px]:top-1/2 min-[901px]:my-0 min-[901px]:-mt-4.25',
                                signs[index - 1],
                            )}
                        >
                            +
                        </span>
                    )}
                    {card}
                </Fragment>
            ))}
        </div>
    );
}
