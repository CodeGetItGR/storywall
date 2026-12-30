import { useTranslations } from 'next-intl';

import { SiteButton } from '@/components/site/shared/SiteButton';
import { SiteFaq } from '@/components/site/shared/SiteFaq';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { landingClickAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import type { FaqEntry } from '@/lib/structuredData';

export function HomeFaq() {
    const t = useTranslations('SiteHome.faq');

    return (
        <SiteFaq
            action={
                <SiteButton
                    arrow
                    className="border border-black/12 min-[901px]:border-0"
                    href={routes.demo}
                    size="home"
                    variant="secondary"
                    {...landingClickAttributes({ event: 'demo', placement: 'faq' })}
                >
                    {t('demo')}
                </SiteButton>
            }
            heading={t.rich('heading', { g: (chunks) => <SiteGradient>{chunks}</SiteGradient> })}
            intro={t('intro')}
            items={t.raw('items') as FaqEntry[]}
            size="home"
        />
    );
}
