import { useLocale, useTranslations } from 'next-intl';

import { HomeCard, HomeCardBig, HomeCardButtons, HomeCardCopy, HomeCardEyebrow, HomeCardName } from '@/components/site/home/HomeCard';
import { HomeProductLink } from '@/components/site/home/HomeCardLinks';
import { HOME_RICH } from '@/components/site/home/homeRich';
import { InvitationScene } from '@/components/site/home/InvitationScene';
import { SiteButton } from '@/components/site/shared/SiteButton';
import { SiteProductIcon } from '@/components/site/shared/SiteProductIcon';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import type { Locale } from '@/i18n/config';
import { landingClickAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import { SITE_SECTION } from '@/lib/site/links';
import { siteScreen } from '@/lib/site/screens';

export function HomeInvitation() {
    const t = useTranslations('SiteHome.invitation');
    const common = useTranslations('SiteHome');
    const locale = useLocale() as Locale;

    return (
        <HomeCard
            art={
                <div className="mt-3.5 -mr-0.75 -mb-2.25 -ml-0.75 min-[901px]:absolute min-[901px]:top-10.75 min-[901px]:right-2.25 min-[901px]:m-0 min-[901px]:w-[min(449px,100vw-490px)]">
                    <InvitationScene
                        baptism={siteScreen('invitation-baptism', locale)}
                        baptismAlt={t('baptismAlt')}
                        wedding={siteScreen('invitation-wedding-dark', locale)}
                        weddingAlt={t('weddingAlt')}
                    />
                </div>
            }
            className="bg-[linear-gradient(100deg,#fff6e1_0%,#fdf1e4_50%,#fbe4e8_100%)] min-[901px]:mt-1.25 min-[901px]:min-h-129.75 min-[901px]:pt-12.5"
            id={SITE_SECTION.products}
        >
            <HomeCardEyebrow>{t.rich('eyebrow', HOME_RICH)}</HomeCardEyebrow>
            <HomeCardName icon={<SiteProductIcon product="invitation" />}>{t.rich('name', HOME_RICH)}</HomeCardName>
            <HomeCardBig className="min-[901px]:max-[959px]:max-w-[calc(100vw-560px)]">
                {t.rich('big', {
                    br: HOME_RICH.d,
                    g: (chunks) => <SiteGradient className="max-[900px]:mt-2 max-[900px]:block">{chunks}</SiteGradient>,
                })}
            </HomeCardBig>
            {/* Short of the pictures around the phones */}
            <HomeCardCopy className="min-[901px]:max-w-[min(388px,100vw-572px)]">{t('copy')}</HomeCardCopy>
            <HomeCardButtons>
                <SiteButton
                    arrow
                    spark
                    href={routes.events.new({ product: 'INVITATION' })}
                    size="home"
                    variant="primary"
                    {...landingClickAttributes({ event: 'create', placement: 'stories' })}
                >
                    {common('tryFree')}
                </SiteButton>
                <HomeProductLink product="invitation">{t('more')}</HomeProductLink>
            </HomeCardButtons>
        </HomeCard>
    );
}
