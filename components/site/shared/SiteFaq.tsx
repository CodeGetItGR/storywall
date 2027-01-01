import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { SiteFaqItem } from '@/components/site/shared/SiteFaqItem';
import { SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import { landingSectionAttributes } from '@/lib/landingTracking';
import { jsonLdHtml } from '@/lib/seo';
import { SITE_SECTION } from '@/lib/site/links';
import { type FaqEntry, faqPageNode } from '@/lib/structuredData';
import { cn } from '@/lib/utils';

type SiteFaqProps = {
    // The home page's button under the intro.
    action?: ReactNode;
    // Drawn in place of an item's own answer, by its position. Search data always keeps the item's own.
    answers?: Record<number, ReactNode>;
    heading: ReactNode;
    intro?: ReactNode;
    items: FaqEntry[];
    size: 'home' | 'product';
};

// The questions with every answer in the page's HTML, and the same ones as search data. A page that draws this adds no
// FAQ data of its own.
export function SiteFaq({ action, answers = {}, heading, intro, items, size }: SiteFaqProps) {
    const t = useTranslations('SiteShared');
    const isHome = size === 'home';
    const list = items.map((item, index) => (
        <SiteFaqItem answer={answers[index] ?? item.a} index={index} key={item.q} question={item.q} size={size} />
    ));

    return (
        <section {...landingSectionAttributes('faq')} id={SITE_SECTION.faq}>
            {isHome ? (
                <div className="mx-auto grid gap-2.5 px-5 pt-10 pb-12.5 min-[901px]:w-[min(var(--site-w),100%-32px)] min-[901px]:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] min-[901px]:gap-10 min-[901px]:px-0 min-[901px]:pt-14 min-[901px]:pb-19">
                    {/* Heading, beside the questions on a computer */}
                    <div className="min-[901px]:sticky min-[901px]:top-25 min-[901px]:self-start">
                        <p className="text-[15px] tracking-[.02em] text-[#444] uppercase">{t('links.faq')}</p>
                        <h2 className={cn(SITE_SERIF, 'mt-5.5 mb-3 text-[32px] leading-[1.1] font-normal min-[901px]:text-[clamp(30px,3.6vw,42px)]')}>
                            {heading}
                        </h2>
                        {intro && <p className="mb-5.5 max-w-75 text-[15px] text-[#444]">{intro}</p>}
                        {action}
                    </div>
                    {/* Questions */}
                    <div>{list}</div>
                </div>
            ) : (
                <div className={cn(SITE_WRAP, 'pt-25 pb-2.5 text-center')}>
                    {/* Heading */}
                    <p className="mb-4 text-[12px] leading-none font-bold tracking-[.16em] text-[#e8615f] uppercase">{t('links.faq')}</p>
                    <h2
                        className={cn(
                            SITE_SERIF,
                            'mx-auto max-w-225 text-[clamp(34px,4vw,52px)] leading-[1.08] font-normal tracking-[-.015em] text-balance',
                        )}
                    >
                        {heading}
                    </h2>
                    {intro && <p className="mt-4 text-[17px] text-[#444]">{intro}</p>}
                    {/* Questions */}
                    <div className="mx-auto mt-10 max-w-205 border-t border-[#eee3dc] text-left">{list}</div>
                </div>
            )}
            {/* Search data */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: jsonLdHtml({ '@context': 'https://schema.org', ...faqPageNode(items) }) }}
            />
        </section>
    );
}
