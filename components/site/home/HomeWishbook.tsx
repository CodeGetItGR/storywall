import { useLocale, useTranslations } from 'next-intl';

import { HomeCard, HomeCardBig, HomeCardButtons, HomeCardCopy, HomeCardEyebrow, HomeCardGold, HomeCardName } from '@/components/site/home/HomeCard';
import { HomeDemoButton } from '@/components/site/home/HomeCardLinks';
import { HomeChecks } from '@/components/site/home/HomeChecks';
import { HOME_RICH } from '@/components/site/home/homeRich';
import type { Wish } from '@/components/site/home/WishCards';
import { WishScene } from '@/components/site/home/WishScene';
import { SiteProductIcon } from '@/components/site/shared/SiteProductIcon';
import type { Locale } from '@/i18n/config';
import { siteScreen } from '@/lib/site/screens';

const CHECKS = ['kinds', 'absent', 'online'] as const;

// The guest book has no page of its own yet, so nothing links to one.
export function HomeWishbook() {
    const t = useTranslations('SiteHome.wishbook');
    const common = useTranslations('SiteHome');
    const locale = useLocale() as Locale;

    return (
        <HomeCard
            reversed
            art={
                <div className="mt-3.5 -ml-2.5 w-[calc(100%+21px)] min-[901px]:col-start-1 min-[901px]:row-start-1 min-[901px]:mt-0 min-[901px]:-ml-10 min-[901px]:h-141.25 min-[901px]:w-120 min-[901px]:self-center">
                    <WishScene
                        copy={{
                            bookAlt: t('bookAlt'),
                            now: t('now'),
                            page: t('page'),
                            phoneAlt: t('phoneAlt'),
                            wishes: t.raw('wishes') as Wish[],
                            writing: t('writing'),
                        }}
                        screen={siteScreen('wishbook', locale)}
                    />
                </div>
            }
            className="bg-[linear-gradient(110deg,#fbe6ec_0%,#fdeee9_45%,#fff9e4_100%)] min-[901px]:mt-10"
            id="wish"
        >
            <HomeCardEyebrow>{t.rich('eyebrow', HOME_RICH)}</HomeCardEyebrow>
            <HomeCardName icon={<SiteProductIcon className="bg-[#fdeee9] text-[#e8615f]" product="wishbook" />}>
                {t.rich('name', HOME_RICH)}
            </HomeCardName>
            <HomeCardBig className="min-[901px]:text-[clamp(28px,3.1vw,37px)] min-[901px]:leading-[1.08]">
                <HomeCardGold>{t.rich('big', HOME_RICH)}</HomeCardGold>
            </HomeCardBig>
            <HomeCardCopy className="min-[901px]:ml-9.25 min-[901px]:w-105">{t.rich('copy', HOME_RICH)}</HomeCardCopy>
            <HomeChecks items={CHECKS.map((key) => ({ key, text: t.rich(`checks.${key}`, HOME_RICH) }))} />
            <HomeCardButtons className="min-[901px]:justify-end">
                <HomeDemoButton>{common('seeDemo')}</HomeDemoButton>
            </HomeCardButtons>
        </HomeCard>
    );
}
