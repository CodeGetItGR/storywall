import { useLocale, useTranslations } from 'next-intl';

import { ComboScene } from '@/components/site/home/ComboScene';
import {
    HOME_CARD_AFTER,
    HomeCard,
    HomeCardBig,
    HomeCardButtons,
    HomeCardCopy,
    HomeCardEyebrow,
    HomeCardGold,
    HomeCardName,
} from '@/components/site/home/HomeCard';
import { HOME_RICH } from '@/components/site/home/homeRich';
import { SiteButton } from '@/components/site/shared/SiteButton';
import { SiteProductIcon } from '@/components/site/shared/SiteProductIcon';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { landingClickAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import { homeReply, homeSong } from '@/lib/site/home/cards';
import { homeProducts } from '@/lib/site/home/sections';
import { SITE_SECTION } from '@/lib/site/links';
import type { SiteBundle, SitePrices } from '@/lib/site/prices';
import { siteScreen } from '@/lib/site/screens';
import { cn } from '@/lib/utils';

const TEAL = 'bg-[linear-gradient(90deg,#0f9f8f,#2bc4b0)] text-white';
// The card's stamp-like edge.
const SCALLOPS =
    '[mask:radial-gradient(9px_at_50%_50%,#000_97%,#0000)_0_0/18px_18px_round,linear-gradient(#000_0_0)_9px_9px/calc(100%-18px)_calc(100%-18px)_no-repeat]';

// All four products together, at the bundle's price.
export function HomeCombo({ prices }: { prices: SitePrices }) {
    const t = useTranslations('SiteHome.combo');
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
            {prices.bundle && <BundleBox bundle={prices.bundle} products={homeProducts(prices).map(({ key }) => key)} />}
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

function BundleBox({ bundle: { before, now, saving }, products }: { bundle: SiteBundle; products: readonly string[] }) {
    const t = useTranslations('SiteHome.combo');

    return (
        <div
            className={cn(
                HOME_CARD_AFTER,
                'relative mt-4.5 flex items-center justify-between gap-2.5 rounded-[14px] border-2 border-transparent px-3 pt-3.25 pb-2.25 shadow-[0_14px_28px_-18px_rgba(20,184,166,.6)] [background:linear-gradient(#fff,#fff)_padding-box,linear-gradient(90deg,#14b8a6,#5eead4)_border-box] min-[901px]:mt-0 min-[901px]:mb-6 min-[901px]:max-w-100 min-[901px]:gap-3 min-[901px]:px-3.5',
            )}
        >
            {before && (
                <span
                    className={cn(
                        TEAL,
                        'absolute -top-2.25 left-3 rounded-full px-2.25 py-0.75 text-[9.5px] leading-none font-bold tracking-[.03em] uppercase min-[901px]:left-3.5',
                    )}
                >
                    {t('best')}
                </span>
            )}
            {/* What is in it */}
            <div className={cn(SITE_SERIF, 'text-[14.5px] leading-[1.2] font-bold min-[901px]:text-[15px]')}>
                <span className="mb-1 flex gap-0.75">
                    {products.map((product) => (
                        <SiteProductIcon className="size-5 [&>svg]:size-2.75" key={product} product={product} />
                    ))}
                </span>
                {t.rich('parts', HOME_RICH)}
            </div>
            {/* Its price */}
            <div className="flex flex-col items-end gap-1 whitespace-nowrap">
                <p className="flex items-baseline gap-1.5">
                    <b className={cn(SITE_SERIF, 'text-[20px] leading-none min-[901px]:text-[22px]')}>{now.label}</b>
                    {before && <s className="text-[12.5px] text-[#999] min-[901px]:text-[13px]">{before}</s>}
                </p>
                {saving && (
                    <p className={cn(TEAL, 'rounded-full px-2 py-0.5 text-[10.5px] leading-[1.2] font-bold')}>{t('save', { amount: saving })}</p>
                )}
            </div>
        </div>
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
