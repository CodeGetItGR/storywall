import type { ReactNode } from 'react';

import { SITE_FOCUS, SITE_SERIF } from '@/components/site/shared/siteStyles';
import { landingFaqAttributes } from '@/lib/landingTracking';
import { cn } from '@/lib/utils';

type SiteFaqItemProps = { answer: ReactNode; index: number; question: string; size: 'home' | 'product' };

const SUMMARY = cn('cursor-pointer list-none [&::-webkit-details-marker]:hidden', SITE_FOCUS);

// One question. Numbered on the home page, larger and plain on the product pages, as on the boards.
export function SiteFaqItem({ answer, index, question, size }: SiteFaqItemProps) {
    if (size === 'home') {
        return (
            <details className="group border-b border-[#f0e2d8] first:border-t" {...landingFaqAttributes(index + 1)}>
                <summary
                    className={cn(
                        SUMMARY,
                        SITE_SERIF,
                        'grid grid-cols-[28px_minmax(0,1fr)_24px] items-center gap-2 px-1 py-4.5 text-[17px] leading-[1.3] hover:text-[#f26c6e] min-[901px]:grid-cols-[34px_minmax(0,1fr)_24px] min-[901px]:text-[18px]',
                    )}
                >
                    <span className="[font-family:'Source_Sans_3',sans-serif] text-[12px] font-semibold text-[#f19b86]">
                        {String(index + 1).padStart(2, '0')}
                    </span>
                    <span>{question}</span>
                    <span
                        aria-hidden="true"
                        className="relative size-6 rounded-full bg-[#fbf3ee] before:absolute before:inset-x-1.75 before:top-2.75 before:h-0.5 before:bg-[#f26c6e] after:absolute after:inset-x-1.75 after:top-2.75 after:h-0.5 after:rotate-90 after:bg-[#f26c6e] after:transition-opacity after:duration-200 group-open:after:opacity-0"
                    />
                </summary>
                <p className="mb-5 ml-9 max-w-140 text-[15.5px] leading-[1.6] text-[#333] min-[901px]:ml-11.5 min-[901px]:text-[15px]">{answer}</p>
            </details>
        );
    }

    return (
        <details className="group border-b border-[#eee3dc]" {...landingFaqAttributes(index + 1)}>
            <summary
                className={cn(
                    SUMMARY,
                    'flex items-center justify-between gap-5 px-0.5 py-4.5 text-[17px] leading-[1.35] font-semibold min-[901px]:px-1 min-[901px]:py-5.5 min-[901px]:text-[19px]',
                )}
            >
                {question}
                <span
                    aria-hidden="true"
                    className="size-8 shrink-0 rounded-full bg-[#fdeee6] text-center text-[22px] leading-8 font-normal text-[#e8615f] transition-transform duration-250 group-open:rotate-45 motion-reduce:transition-none"
                >
                    +
                </span>
            </summary>
            <p className="pr-2 pb-5.5 pl-1 text-[16px] leading-[1.55] text-[#555] min-[901px]:pr-12 min-[901px]:text-[17px]">{answer}</p>
        </details>
    );
}
