import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { HomeArrow } from '@/components/site/home/HomeArrow';
import { HOME_RICH_WIDE } from '@/components/site/home/homeRich';
import { SITE_GRADIENT_TEXT, SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import { landingSectionAttributes } from '@/lib/landingTracking';
import { cn } from '@/lib/utils';

const STEPS: readonly { key: 'create' | 'share' | 'unfold'; icon: ReactNode }[] = [
    {
        key: 'create',
        icon: (
            <>
                <rect height="12" rx="2" width="12" x="1" y="1" />
                <path d="M7 4.5v5M4.5 7h5" />
            </>
        ),
    },
    {
        key: 'share',
        icon: (
            <>
                <rect height="5" rx="1" width="5" x="1" y="1" />
                <rect height="5" rx="1" width="5" x="8" y="1" />
                <rect height="5" rx="1" width="5" x="1" y="8" />
                <path d="M8 8h2v2h3M8 12h5" />
            </>
        ),
    },
    {
        key: 'unfold',
        icon: (
            <>
                <rect height="12" rx="2" width="12" x="1" y="1" />
                <path d="M4 5h6M4 8.5h4" />
            </>
        ),
    },
];

export function HomeSteps() {
    const t = useTranslations('SiteHome.how');

    return (
        <section
            {...landingSectionAttributes('how_it_works')}
            className={cn(
                SITE_WRAP,
                'pt-8.5 pb-2.5 max-[900px]:w-full max-[900px]:px-5 min-[901px]:grid min-[901px]:grid-cols-[190px_70px_repeat(3,minmax(0,1fr))] min-[901px]:items-center min-[901px]:pb-6.5 min-[901px]:pl-12',
            )}
        >
            {/* Title */}
            <div>
                <p className="mb-1.5 text-[12px] uppercase min-[901px]:mb-2 min-[901px]:text-[11px]">{t('eyebrow')}</p>
                <h2
                    className={cn(
                        SITE_SERIF,
                        SITE_GRADIENT_TEXT,
                        'mb-2.5 text-[32px] leading-[1.05] font-normal min-[901px]:mb-0 min-[901px]:text-[26px]',
                    )}
                >
                    {t.rich('heading', HOME_RICH_WIDE)}
                </h2>
            </div>
            <HomeArrow />
            {/* Steps */}
            {STEPS.map(({ key, icon }, index) => (
                <div
                    className="border-[#f5dcc4] py-4.5 max-[900px]:border-b max-[900px]:last:border-b-0 min-[901px]:min-h-27 min-[901px]:border-l min-[901px]:border-[#f3dfcf] min-[901px]:px-4.5 min-[901px]:py-0"
                    key={key}
                >
                    <p
                        aria-hidden="true"
                        className="flex items-center gap-1 text-[15px] text-[#f78c5f] min-[901px]:text-[12px] min-[901px]:text-[#f5b29a]"
                    >
                        0{index + 1}
                        <svg
                            className="size-4 min-[901px]:size-3.25"
                            fill="none"
                            stroke="#f19b86"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="1.2"
                            viewBox="0 0 14 14"
                        >
                            {icon}
                        </svg>
                    </p>
                    <h3 className={cn(SITE_SERIF, 'mt-1.5 mb-1 text-[21px] leading-[1.2] font-normal min-[901px]:mt-2 min-[901px]:text-[19px]')}>
                        {t(`steps.${key}.title`)}
                    </h3>
                    <p className="text-[14.5px] leading-[1.45] min-[901px]:max-w-37.5 min-[901px]:text-[12.5px] min-[901px]:leading-[1.35]">
                        {t(`steps.${key}.text`)}
                    </p>
                </div>
            ))}
        </section>
    );
}
