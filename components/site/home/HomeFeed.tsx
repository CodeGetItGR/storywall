import { useLocale, useTranslations } from 'next-intl';

import { FeedScene } from '@/components/site/home/FeedScene';
import { HomeCard, HomeCardBig, HomeCardButtons, HomeCardCopy, HomeCardEyebrow, HomeCardGold, HomeCardName } from '@/components/site/home/HomeCard';
import { HomeDemoButton, HomeProductLink } from '@/components/site/home/HomeCardLinks';
import { HomeChecks } from '@/components/site/home/HomeChecks';
import { HomeIncluded } from '@/components/site/home/HomeIncluded';
import { HOME_RICH, HOME_RICH_WIDE } from '@/components/site/home/homeRich';
import { SiteProductIcon } from '@/components/site/shared/SiteProductIcon';
import type { Locale } from '@/i18n/config';
import { homeReply, homeSong } from '@/lib/site/home/cards';
import { siteScreen } from '@/lib/site/screens';

const CHECKS = ['posts', 'private', 'reactions'] as const;

export function HomeFeed() {
    const t = useTranslations('SiteHome.feed');
    const common = useTranslations('SiteHome');
    const locale = useLocale() as Locale;

    return (
        <HomeCard
            reversed
            art={
                <div className="mt-3.5 -mr-5 -ml-1.25 min-[901px]:absolute min-[901px]:top-21 min-[901px]:left-9.25 min-[901px]:m-0 min-[901px]:w-118">
                    <FeedScene
                        copy={{ feedAlt: t('feedAlt'), newPost: t('newPost'), postAlt: t('postAlt'), reply: homeReply(t), song: homeSong(t) }}
                        screens={{
                            bar: siteScreen('feed-bar', locale),
                            feed: siteScreen('feed-top', locale),
                            newPost: siteScreen('feed-new-post', locale),
                            post: siteScreen('feed-post', locale),
                            strip: siteScreen('feed-strip', locale),
                        }}
                    />
                </div>
            }
            below={
                <HomeIncluded
                    heading={t('included.heading')}
                    items={[
                        { art: 'included-qr', text: t('included.qr') },
                        { art: 'included-rsvp', text: t('included.rsvp') },
                        { art: 'included-wishbook', text: t('included.wishbook') },
                    ]}
                    size="small"
                />
            }
            className="bg-[linear-gradient(110deg,#d6f1f4_0%,#e7f6ee_45%,#f8fbe4_100%)] min-[901px]:-mt-2.25"
            id="feed"
        >
            <HomeCardEyebrow>{t('eyebrow')}</HomeCardEyebrow>
            <HomeCardName icon={<SiteProductIcon product="socialFeed" />}>{t.rich('name', HOME_RICH)}</HomeCardName>
            <HomeCardBig>
                <HomeCardGold>{t('big')}</HomeCardGold>
            </HomeCardBig>
            <HomeCardCopy>{t.rich('copy', HOME_RICH_WIDE)}</HomeCardCopy>
            <HomeChecks items={CHECKS.map((key) => ({ key, text: t.rich(`checks.${key}`, HOME_RICH) }))} />
            <HomeCardButtons className="min-[901px]:justify-end">
                <HomeDemoButton>{common('seeDemo')}</HomeDemoButton>
                <HomeProductLink product="socialFeed">{t('more')}</HomeProductLink>
            </HomeCardButtons>
        </HomeCard>
    );
}
