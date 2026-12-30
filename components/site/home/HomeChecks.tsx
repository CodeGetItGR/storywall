import type { ReactNode } from 'react';

import { HOME_CARD_AFTER } from '@/components/site/home/HomeCard';
import { SiteCheck } from '@/components/site/shared/SiteCheck';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { cn } from '@/lib/utils';

// What a product does: ticks at the right on a computer, dots at the left on a phone.
export function HomeChecks({ items }: { items: readonly { key: string; text: ReactNode }[] }) {
    return (
        <ul
            className={cn(
                HOME_CARD_AFTER,
                SITE_SERIF,
                'mt-3.5 text-[16.5px] leading-[1.35] min-[901px]:mt-0 min-[901px]:mb-7.5 min-[901px]:text-[16px] min-[901px]:leading-[1.3]',
            )}
        >
            {items.map(({ key, text }) => (
                <li
                    className="relative py-1.75 pl-4.5 before:absolute before:top-3.75 before:left-0 before:size-1.75 before:rounded-full before:bg-[linear-gradient(90deg,#f26a70_0%,#f8935c_45%,#ffc843_100%)] min-[901px]:mb-3.5 min-[901px]:flex min-[901px]:items-center min-[901px]:justify-end min-[901px]:gap-3 min-[901px]:p-0 min-[901px]:before:hidden"
                    key={key}
                >
                    <span>{text}</span>
                    <SiteCheck className="h-6 w-6.5 max-[900px]:hidden" />
                </li>
            ))}
        </ul>
    );
}
