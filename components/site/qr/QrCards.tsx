import { getTranslations } from 'next-intl/server';

import { QrCardsStage, type QrCardsWords } from '@/components/site/qr/QrCardsStage';
import { QrFacts, QrFactStrong } from '@/components/site/qr/QrFacts';
import { SiteGradient, SiteSectionHead } from '@/components/site/shared/SiteSectionHead';
import { SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { QR_CARDS_ID } from '@/lib/site/qr';
import { cn } from '@/lib/utils';

const FACT_ICONS = ['print', 'file', 'styles', 'code'] as const;

export async function QrCards({ locale }: { locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr' });
    const words: QrCardsWords = {
        a5: t('cards.a5'),
        a6: t('cards.a6'),
        designs: t.raw('cards.designs'),
        next: t('cards.next'),
        page: t('tryIt.page'),
        picks: t.raw('cards.picks'),
        previous: t('cards.previous'),
    };

    return (
        <section aria-label={t('cards.label')} className="pt-5 pb-16 min-[901px]:pt-9 min-[901px]:pb-22.5" id={QR_CARDS_ID}>
            <div className={cn(SITE_WRAP, 'max-[900px]:w-full')}>
                {/* Heading */}
                <SiteSectionHead
                    intro={t('cards.intro')}
                    size="product"
                    title={t.rich('cards.title', { g: (chunks) => <SiteGradient block>{chunks}</SiteGradient> })}
                />
                <div className="mx-3 rounded-[30px] bg-[linear-gradient(115deg,#e8f7f1_0%,#f5f7ec_50%,#fff3dd_100%)] px-3 pt-8.5 pb-8 min-[901px]:mx-0 min-[901px]:rounded-[36px] min-[901px]:px-8.5 min-[901px]:pt-13 min-[901px]:pb-11">
                    {/* Cards, phone and designs */}
                    <QrCardsStage locale={locale} words={words} />
                    {/* What you get */}
                    <QrFacts
                        facts={FACT_ICONS.map((icon, index) => ({
                            icon,
                            text: t.rich(`cards.facts.${index}`, { b: (chunks) => <QrFactStrong>{chunks}</QrFactStrong> }),
                        }))}
                    />
                </div>
            </div>
        </section>
    );
}
