import { useTranslations } from 'next-intl';

import { SITE_GRADIENT_TEXT, SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import { landingSectionAttributes } from '@/lib/landingTracking';
import { cn } from '@/lib/utils';

// How it works, in three steps.
export function StepsSection() {
    const t = useTranslations('SiteSocialFeed.steps');

    return (
        <section
            className={cn(
                SITE_WRAP,
                'grid grid-cols-[1fr] items-center gap-4 px-5 pt-17.5 pb-10 min-[901px]:grid-cols-[200px_72px_repeat(3,minmax(0,1fr))] min-[901px]:gap-0 min-[901px]:pt-19.5 min-[901px]:pr-0 min-[901px]:pb-17.5 min-[901px]:pl-12',
            )}
            {...landingSectionAttributes('how_it_works')}
        >
            {/* Heading */}
            <div>
                <p className="mx-0 mt-0 mb-1.5 text-[11px] uppercase">{t('eyebrow')}</p>
                <h2 className={cn(SITE_SERIF, SITE_GRADIENT_TEXT, 'text-[28px] leading-[1.05] font-normal')}>
                    {t.rich('title', { br: () => <br /> })}
                </h2>
            </div>
            <svg aria-hidden="true" className="hidden h-3.5 w-11 min-[901px]:block" fill="none" viewBox="0 0 44 14">
                <defs>
                    <linearGradient gradientUnits="userSpaceOnUse" id="feed-steps-arrow" x1="0" x2="44" y1="0" y2="0">
                        <stop offset="0" stopColor="#f26c6e" />
                        <stop offset="1" stopColor="#ffc644" />
                    </linearGradient>
                </defs>
                <path
                    d="M1 7h40M35 1.5L41.5 7 35 12.5"
                    stroke="url(#feed-steps-arrow)"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                />
            </svg>
            {/* Steps */}
            {(t.raw('items') as { title: string; text: string }[]).map(({ title, text }, index) => (
                <div
                    className="min-h-0 self-start border-t border-l-0 border-[#f3dfcf] px-0 pt-3.5 pb-0 min-[901px]:min-h-24 min-[901px]:border-t-0 min-[901px]:border-l min-[901px]:border-[#f3dfcf] min-[901px]:px-5 min-[901px]:py-0"
                    key={title}
                >
                    <div className="text-[12px] text-[#f19b86]">{`0${index + 1}`}</div>
                    <h3 className={cn(SITE_SERIF, 'mx-0 my-1 text-[20px] leading-[1.2] font-normal')}>{title}</h3>
                    <p className="text-[15px] leading-[1.4] min-[901px]:text-[12.5px]">{text}</p>
                </div>
            ))}
        </section>
    );
}
