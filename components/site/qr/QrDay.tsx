import { getTranslations } from 'next-intl/server';

import { QrDayTabs } from '@/components/site/qr/QrDayTabs';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { cn } from '@/lib/utils';

export async function QrDay({ locale }: { locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr.day' });

    return (
        <section aria-label={t('label')} className="pt-5 pb-16 min-[901px]:pt-9 min-[901px]:pb-22.5" id="imera">
            <div className={cn(SITE_WRAP, 'max-[900px]:w-[calc(100%-24px)]')}>
                <QrDayTabs
                    heading={
                        <div className="[container-type:inline-size] mb-3.5 text-center min-[901px]:mb-13">
                            <p className="mb-2.5 text-[12px] leading-none font-bold tracking-[.16em] text-[#e8615f] uppercase">{t('eyebrow')}</p>
                            <h2
                                className={cn(
                                    SITE_SERIF,
                                    'mb-4 text-[6.6cqw] leading-[1.25] font-normal tracking-[-.01em] whitespace-nowrap min-[901px]:mb-0 min-[901px]:text-[42px] min-[901px]:leading-[1.08]',
                                )}
                            >
                                {t.rich('title', { g: (chunks) => <SiteGradient block>{chunks}</SiteGradient> })}
                            </h2>
                        </div>
                    }
                    label={t('pick')}
                    names={t.raw('tabs')}
                    steps={t.raw('steps')}
                />
            </div>
        </section>
    );
}
