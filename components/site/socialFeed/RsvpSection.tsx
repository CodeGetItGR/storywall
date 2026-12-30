import { useTranslations } from 'next-intl';

import { SiteGradient, SiteSectionHead } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { FeedScene } from '@/components/site/socialFeed/FeedMotion';
import { FeedTile, type FeedTileIcon } from '@/components/site/socialFeed/FeedTile';
import { MoreLine } from '@/components/site/socialFeed/MoreLine';
import { RsvpAnswers } from '@/components/site/socialFeed/RsvpAnswers';
import { RsvpPhones } from '@/components/site/socialFeed/RsvpPhones';
import { SectionName } from '@/components/site/socialFeed/SectionName';
import { WithBadge, WithoutBadge } from '@/components/site/socialFeed/WithBadge';
import { cn } from '@/lib/utils';

const BENEFIT_ICONS: FeedTileIcon[] = ['coming', 'plusOnes', 'reports'];

// Answers from everywhere, or all in one list. `moreHref`: the invitation page's part about replies, once it is open.
export function RsvpSection({ moreHref }: { moreHref: string | null }) {
    const t = useTranslations('SiteSocialFeed.rsvp');

    return (
        <section
            className="mx-auto my-0 w-full px-0 pt-5 pb-16 min-[901px]:w-[min(1048px,100%_-_32px)] min-[901px]:px-0 min-[901px]:pt-9 min-[901px]:pb-22.5"
            id="rsvp"
        >
            {/* Heading */}
            <SiteSectionHead
                className="max-w-235 [&_h2]:min-[901px]:text-[clamp(34px,4.1vw,50px)]"
                eyebrow={<SectionName icon="reply">{t('name')}</SectionName>}
                size="product"
                title={t.rich('title', { g: (chunks) => <SiteGradient block>{chunks}</SiteGradient> })}
                intro={
                    <span className="mx-auto mt-4.5 block max-w-155 text-[18px] leading-[1.45] text-balance min-[901px]:text-[19px]">
                        {t('intro')}
                    </span>
                }
            />
            {/* Without StoryWall on the left, with it on the right */}
            <FeedScene
                className="@container relative aspect-[100/207] [--u:0cqw] before:absolute before:inset-x-[3cqw] before:top-0 before:h-[112cqw] before:rounded-[30px] before:bg-[#ecebe9] before:content-[''] min-[901px]:aspect-[100/51.5] min-[901px]:[--u:-5cqw] min-[901px]:before:bottom-0 min-[901px]:before:left-0 min-[901px]:before:h-auto min-[901px]:before:w-[35.6cqw] min-[901px]:before:rounded-[40px]"
                phoneRate={1.5}
                rate={1.25}
                start={0.35}
            >
                <div className="absolute top-[7cqw] left-[8.5cqw] origin-top-left whitespace-nowrap text-[#1d1d1f] max-[375px]:scale-90 max-[339px]:scale-82 min-[901px]:top-[3.2cqw] min-[901px]:left-[3.2cqw]">
                    <WithoutBadge className="mb-2.5 -ml-1 min-[901px]:mb-2.25">{t('without')}</WithoutBadge>
                    <p className="text-[20px] leading-[1.35] text-[#6f6a65]">{t('withoutText')}</p>
                </div>
                <div className="absolute top-[115.5cqw] right-[3cqw] bottom-0 left-[3cqw] overflow-hidden rounded-[30px] bg-[linear-gradient(160deg,#e2f4ec_0%,#f3f8ee_48%,#fff3e9_100%)] min-[901px]:top-0 min-[901px]:right-0 min-[901px]:left-[37.4cqw] min-[901px]:rounded-[40px]">
                    <div className="absolute top-[7cqw] left-[5.5cqw] origin-top-left whitespace-nowrap text-[#1d1d1f] max-[375px]:scale-90 max-[339px]:scale-82 min-[901px]:top-[3.2cqw] min-[901px]:left-[4.5cqw]">
                        <WithBadge className="mb-2.5 -ml-1 min-[901px]:mb-2.25">{t('with')}</WithBadge>
                        <p className="text-[20px] leading-[1.35]">{t.rich('withText', { g: (chunks) => <SiteGradient>{chunks}</SiteGradient> })}</p>
                    </div>
                    <RsvpPhones />
                </div>
                <RsvpAnswers />
            </FeedScene>
            {/* What the host gets */}
            <ul className="mx-0 mt-10 mb-0 grid grid-cols-1 gap-7 px-6 py-0 min-[901px]:mx-0 min-[901px]:mt-8.5 min-[901px]:mb-0 min-[901px]:grid-cols-3 min-[901px]:px-5 min-[901px]:py-0">
                {(t.raw('benefits') as { title: string; text: string }[]).map(({ title, text }, index) => (
                    <li className="group/tile flex items-center gap-4.5" key={title}>
                        <FeedTile className="size-17.5 rounded-[22px] min-[901px]:size-16.5" icon={BENEFIT_ICONS[index]} iconClassName="size-9.5" />
                        <div>
                            <h3 className={cn(SITE_SERIF, 'mx-0 mt-0 mb-1 text-[25px] leading-[1.15] font-normal min-[901px]:text-[24px]')}>
                                {title}
                            </h3>
                            <p className="text-[17px] leading-[1.35] text-[#444] min-[901px]:text-[16.5px]">{text}</p>
                        </div>
                    </li>
                ))}
            </ul>
            <MoreLine href={moreHref} more={t('more')}>
                {t('included')}
            </MoreLine>
        </section>
    );
}
