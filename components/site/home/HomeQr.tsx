import { useLocale, useTranslations } from 'next-intl';

import {
    HOME_CARD_AFTER,
    HomeCard,
    HomeCardBig,
    HomeCardButtons,
    HomeCardCopy,
    HomeCardEyebrow,
    HomeCardName,
} from '@/components/site/home/HomeCard';
import { HomeDemoButton, HomeProductLink } from '@/components/site/home/HomeCardLinks';
import { HomeIncluded } from '@/components/site/home/HomeIncluded';
import { HOME_RICH } from '@/components/site/home/homeRich';
import { QrScene } from '@/components/site/home/QrScene';
import { SiteProductIcon } from '@/components/site/shared/SiteProductIcon';
import { SITE_GRADIENT_TEXT, SITE_SERIF } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { siteScreen } from '@/lib/site/screens';
import { cn } from '@/lib/utils';

export function HomeQr() {
    const t = useTranslations('SiteHome.qr');
    const common = useTranslations('SiteHome');
    const locale = useLocale() as Locale;

    return (
        <HomeCard
            art={
                <div className="mt-3.5 min-[901px]:absolute min-[901px]:top-20 min-[901px]:right-4.25 min-[901px]:mt-0 min-[901px]:w-111.5">
                    <QrScene
                        copy={{ codeAlt: t('codeAlt'), galleryAlt: t('galleryAlt'), pageAlt: t('pageAlt') }}
                        screens={{ gallery: siteScreen('gallery', locale), page: siteScreen('qr-choices', locale) }}
                    />
                </div>
            }
            below={
                <HomeIncluded
                    heading={t('offers.heading')}
                    items={[
                        { art: 'offer-one', text: t.rich('offers.one', HOME_RICH) },
                        { art: 'offer-cards', text: t.rich('offers.cards', HOME_RICH) },
                        { art: 'offer-designs', text: t.rich('offers.designs', HOME_RICH) },
                        { art: 'offer-no-app', text: t.rich('offers.noApp', HOME_RICH) },
                        { art: 'offer-quality', text: t.rich('offers.quality', HOME_RICH) },
                    ]}
                    size="large"
                />
            }
            className="bg-[linear-gradient(110deg,#f6e6ff_0%,#fcf1f0_50%,#ffedcf_100%)] min-[901px]:mt-5.5"
            id="qr"
        >
            <HomeCardEyebrow>{t.rich('eyebrow', HOME_RICH)}</HomeCardEyebrow>
            <HomeCardName icon={<SiteProductIcon product="qr" />}>{t.rich('name', HOME_RICH)}</HomeCardName>
            <HomeCardBig className={SITE_GRADIENT_TEXT}>{t('big')}</HomeCardBig>
            <p
                className={cn(
                    HOME_CARD_AFTER,
                    SITE_SERIF,
                    'mt-3 text-[17px] leading-[1.35] font-bold min-[901px]:mt-0 min-[901px]:text-[19px] min-[901px]:leading-[1.25]',
                )}
            >
                {t('quote')}
            </p>
            <p className={cn(HOME_CARD_AFTER, 'text-[15.5px] min-[901px]:mt-0.5 min-[901px]:mb-10 min-[901px]:text-[14.5px]')}>{t('question')}</p>
            <HomeCardCopy className="min-[901px]:w-97">{t('copy')}</HomeCardCopy>
            <HomeCardButtons>
                <HomeDemoButton>{common('seeDemo')}</HomeDemoButton>
                <HomeProductLink product="qr">{t('more')}</HomeProductLink>
            </HomeCardButtons>
        </HomeCard>
    );
}
