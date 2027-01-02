import { getTranslations } from 'next-intl/server';

import { QrHeroArt } from '@/components/site/qr/QrHeroArt';
import { QrHeroStrip } from '@/components/site/qr/QrHeroStrip';
import { SiteButton } from '@/components/site/shared/SiteButton';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import type { EventTypeConvention } from '@/lib/api/types';
import { landingClickAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import { QR_CARDS_ID } from '@/lib/site/qr';
import { cn } from '@/lib/utils';

export async function QrHero({ live, locale }: { live: readonly EventTypeConvention[]; locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr' });

    return (
        <section
            aria-label={t('hero.label')}
            className="relative flex flex-col overflow-x-clip bg-[linear-gradient(105deg,#f6e6ff_0%,color-mix(in_srgb,color-mix(in_srgb,#f6e6ff,#ffedcf)_65%,#fff)_50%,#ffedcf_100%)] pb-14.5 min-[901px]:mx-auto min-[901px]:mt-1 min-[901px]:block min-[901px]:min-h-157.75 min-[901px]:w-[min(1048px,100%-32px)] min-[901px]:overflow-visible min-[901px]:rounded-[40px] min-[901px]:pb-0"
        >
            {/* Words */}
            <div className="relative z-1 px-5 pt-8.5 min-[901px]:w-[52%] min-[901px]:pt-46.5 min-[901px]:pr-0 min-[901px]:pb-30 min-[901px]:pl-21.5 min-[901px]:max-[1080px]:pl-11">
                <h1
                    className={cn(
                        SITE_SERIF,
                        'mb-3.5 text-[clamp(21px,6.3vw,27px)] leading-[1.1] font-normal tracking-[-.005em] whitespace-nowrap min-[901px]:mb-5.5 min-[901px]:text-[27px]',
                    )}
                >
                    {t.rich('h1', { b: (chunks) => <b className="text-[clamp(23px,6.8vw,29px)] min-[901px]:text-[29px]">{chunks}</b> })}
                </h1>
                <p
                    className={cn(
                        SITE_SERIF,
                        'mb-5.5 w-fit bg-[linear-gradient(90deg,#ee4f62,#fb7a35_60%,#f7931e)] bg-clip-text pb-1 text-[clamp(22px,7.4vw,40px)] leading-[1.06] font-bold tracking-[-.005em] whitespace-nowrap text-transparent min-[901px]:mb-8.5 min-[901px]:text-[36px] min-[901px]:leading-[1.02] min-[901px]:max-[1080px]:text-[32px]',
                    )}
                >
                    {t.rich('hero.title', { br: () => <br /> })}
                </p>
                <p className="mb-6.5 text-[16px] leading-[1.7] min-[901px]:mb-10 min-[901px]:max-w-95 min-[901px]:text-[15px] min-[901px]:leading-[2]">
                    {t('hero.lead')}
                </p>
                {/* Demo and designs */}
                <div className="flex flex-wrap gap-2.5">
                    <SiteButton
                        arrow
                        spark
                        {...landingClickAttributes({ event: 'demo', placement: 'hero' })}
                        href={routes.demo}
                        size="product"
                        variant="primary"
                    >
                        {t('hero.demo')}
                    </SiteButton>
                    <SiteButton href={`#${QR_CARDS_ID}`} size="product" variant="secondary">
                        {t('hero.designs')}
                    </SiteButton>
                </div>
            </div>
            {/* Picture */}
            <QrHeroArt
                className="relative mx-auto mt-6.5 mb-1 w-[calc(100%-24px)] max-w-115 min-[901px]:absolute min-[901px]:-top-1.5 min-[901px]:left-126.5 min-[901px]:m-0 min-[901px]:w-142 min-[901px]:max-w-none min-[901px]:max-[1080px]:top-15 min-[901px]:max-[1080px]:right-0 min-[901px]:max-[1080px]:left-auto min-[901px]:max-[1080px]:w-1/2"
                locale={locale}
            />
            {/* Event types and features */}
            <QrHeroStrip live={live} locale={locale} />
        </section>
    );
}
