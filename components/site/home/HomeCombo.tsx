import { useLocale, useTranslations } from 'next-intl';

import { ComboPrice } from '@/components/site/home/ComboPrice';
import { ComboScene } from '@/components/site/home/ComboScene';
import { HomeCard, HomeCardBig, HomeCardButtons, HomeCardCopy, HomeCardEyebrow, HomeCardGold, HomeCardName } from '@/components/site/home/HomeCard';
import { HOME_RICH } from '@/components/site/home/homeRich';
import { SiteButton } from '@/components/site/shared/SiteButton';
import type { Locale } from '@/i18n/config';
import { landingClickAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import { homeReply, homeSong } from '@/lib/site/home/cards';
import { HOME_PRODUCTS } from '@/lib/site/home/sections';
import { SITE_SECTION } from '@/lib/site/links';
import { siteScreen } from '@/lib/site/screens';
import { cn } from '@/lib/utils';

// The card's stamp-like edge.
const SCALLOPS =
    '[mask:radial-gradient(9px_at_50%_50%,#000_97%,#0000)_0_0/18px_18px_round,linear-gradient(#000_0_0)_9px_9px/calc(100%-18px)_calc(100%-18px)_no-repeat]';

// All four products together, at the bundle's price.
export function HomeCombo() {
    const t = useTranslations('SiteHome.combo');
    const journey = useTranslations('SiteHome.journey');
    const feed = useTranslations('SiteHome.feed');
    const locale = useLocale() as Locale;

    return (
        <HomeCard
            art={
                <div className="mt-3.5 min-[901px]:absolute min-[901px]:top-14.5 min-[901px]:right-0 min-[901px]:mt-0 min-[901px]:w-116.25">
                    <ComboScene
                        copy={{ feedAlt: t('feedAlt'), invitationAlt: t('invitationAlt'), reply: homeReply(feed), song: homeSong(feed) }}
                        screens={{ feed: siteScreen('feed-top', locale), invitation: siteScreen('invitation-wedding', locale) }}
                    />
                </div>
            }
            className={cn(
                SCALLOPS,
                'rounded-[3px] bg-[linear-gradient(105deg,#fff4dc_0%,#fff0de_50%,#fde0cb_100%)] min-[901px]:mt-0 min-[901px]:min-h-139.25 min-[901px]:rounded-[4px] min-[901px]:py-8.5',
            )}
            id="combo"
        >
            <HomeCardEyebrow>{t.rich('eyebrow', HOME_RICH)}</HomeCardEyebrow>
            <HomeCardName className="rounded-[20px] min-[901px]:mt-3 min-[901px]:rounded-[22px] [&>span]:first:-my-3" icon={<SparkIcon />}>
                {t.rich('name', HOME_RICH)}
            </HomeCardName>
            <HomeCardBig className="min-[901px]:mb-4.5">
                <HomeCardGold>{t.rich('big', { br: HOME_RICH.d })}</HomeCardGold>
            </HomeCardBig>
            <HomeCardCopy className="min-[901px]:w-100">{t.rich('copy', HOME_RICH)}</HomeCardCopy>
            <ComboPrice
                best={t('best')}
                from={journey.raw('from') as string}
                products={HOME_PRODUCTS.map(({ key }) => key)}
                save={t.raw('save') as string}
            >
                {t.rich('parts', HOME_RICH)}
            </ComboPrice>
            <HomeCardButtons>
                <SiteButton
                    arrow
                    spark
                    className="normal-case"
                    href={routes.events.new({ product: 'ALL' })}
                    size="home"
                    variant="primary"
                    {...landingClickAttributes({ event: 'plan', plan: 'ALL' })}
                >
                    {t('take')}
                </SiteButton>
                <SiteButton
                    arrow
                    href={`#${SITE_SECTION.packages}`}
                    size="home"
                    variant="secondary"
                    {...landingClickAttributes({ event: 'plans', placement: 'stories' })}
                >
                    {t('packages')}
                </SiteButton>
            </HomeCardButtons>
        </HomeCard>
    );
}

function SparkIcon() {
    return (
        <span className="grid place-items-center rounded-full bg-[#fdeee9] text-[#e8615f]">
            <svg
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                viewBox="0 0 24 24"
            >
                <path d="M10 4l1.6 5.4L17 11l-5.4 1.6L10 18l-1.6-5.4L3 11l5.4-1.6zM18.5 3v4M16.5 5h4M18 17v3M16.5 18.5h3" />
            </svg>
        </span>
    );
}
