import { getTranslations } from 'next-intl/server';

import { QrArrow } from '@/components/site/qr/QrArrow';
import { QrDayAfter } from '@/components/site/qr/QrDayAfter';
import { QrFacts, QrFactStrong } from '@/components/site/qr/QrFacts';
import { QrOnTheDay } from '@/components/site/qr/QrOnTheDay';
import { SiteGradient, SiteSectionHead } from '@/components/site/shared/SiteSectionHead';
import { SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { cn } from '@/lib/utils';

const FACT_ICONS = ['lock', 'star', 'download'] as const;

export async function QrCollection({ locale }: { locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr.collection' });

    return (
        <section aria-label={t('label')} className="min-[901px]:py-10" id="syllogi">
            <div className={cn(SITE_WRAP, 'max-[900px]:w-full')}>
                {/* Heading */}
                <SiteSectionHead
                    className="mb-13 max-w-215 px-1.5 pt-8.5 min-[901px]:mb-19 min-[901px]:pt-0 max-[900px]:[&_h2]:text-[32px] max-[900px]:[&_h2]:leading-[1.12] [&>p]:max-w-180 [&>p]:text-balance max-[900px]:[&>p]:text-[16.5px]"
                    intro={t('intro')}
                    size="product"
                    title={t.rich('title', { g: (chunks) => <SiteGradient block>{chunks}</SiteGradient> })}
                />
                {/* 1: the code on the tables */}
                <QrOnTheDay locale={locale} />
                <QrArrow />
                {/* 2: the link the day after */}
                <QrDayAfter locale={locale} />
                {/* What you get */}
                <QrFacts
                    facts={FACT_ICONS.map((icon, index) => ({
                        icon,
                        text: t.rich(`facts.${index}`, { b: (chunks) => <QrFactStrong>{chunks}</QrFactStrong> }),
                    }))}
                />
            </div>
        </section>
    );
}
