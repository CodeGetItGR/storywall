import { useTranslations } from 'next-intl';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { FeedTile, type FeedTileIcon } from '@/components/site/socialFeed/FeedTile';
import { GuestPhotoStrip } from '@/components/site/socialFeed/GuestPhotoStrip';
import { QrAlbum } from '@/components/site/socialFeed/QrAlbum';
import { QrExample } from '@/components/site/socialFeed/QrExample';
import { QrSteps } from '@/components/site/socialFeed/QrSteps';
import { WithBadge } from '@/components/site/socialFeed/WithBadge';
import { cn } from '@/lib/utils';

// Two of the page's drawings, in the album's colours.
const CHECKS: { icon: FeedTileIcon; tone?: string }[] = [
    { icon: 'posts', tone: '[--k2:#7bdcb9] [--k:#1fa58c]' },
    { icon: 'scan' },
    { icon: 'wishbook' },
    { icon: 'private', tone: '[--k2:#b09af5] [--k:#7455d9]' },
];

// With StoryWall every photo lands in one album.
export function QrWith() {
    const t = useTranslations('SiteSocialFeed.qr.with');

    return (
        <div className="mx-0 mt-5.5 mb-0 overflow-hidden rounded-[0] bg-[linear-gradient(160deg,#ffdfe3_0%,#ffe9da_34%,#fff2cf_66%,#def3ec_100%)] px-0 pt-14.5 pb-15 min-[901px]:mx-0 min-[901px]:mt-4.5 min-[901px]:mb-0 min-[901px]:rounded-[40px] min-[901px]:px-0 min-[901px]:pt-13.5 min-[901px]:pb-12.5">
            <WithBadge className="mx-auto mb-5">{t('label')}</WithBadge>
            <p
                className={cn(
                    SITE_SERIF,
                    'mx-auto my-0 max-w-205 px-5 py-0 text-center text-[27px] leading-[1.25] font-normal text-balance min-[901px]:px-10 min-[901px]:py-0 min-[901px]:text-[32px]',
                )}
            >
                {t('intro')}
            </p>
            <QrAlbum />
            <QrSteps />
            <GuestPhotoStrip />
            <QrExample />
            {/* What the album gives */}
            <ul className="mx-0 mt-14 mb-0 grid grid-cols-2 gap-3.5 px-4 py-0 min-[901px]:mx-0 min-[901px]:mt-12 min-[901px]:mb-0 min-[901px]:grid-cols-4 min-[901px]:gap-4 min-[901px]:px-11 min-[901px]:py-0">
                {(t.raw('checks') as { title: string; text: string }[]).map(({ title, text }, index) => (
                    <li
                        className="group/tile flex flex-col items-center gap-3.5 rounded-[26px] bg-white px-2.5 pt-6.5 pb-6 text-center min-[901px]:gap-4.5 min-[901px]:rounded-[30px] min-[901px]:px-3.5 min-[901px]:pt-7 min-[901px]:pb-6.5"
                        key={title}
                    >
                        <FeedTile
                            className={cn('size-16.5 rounded-[24px] min-[901px]:size-18', CHECKS[index].tone)}
                            icon={CHECKS[index].icon}
                            iconClassName="size-10.5"
                        />
                        <p className="text-[16.5px] leading-[1.35] text-balance text-[#3b3b3b] min-[901px]:text-[17.5px]">
                            <b
                                className={cn(
                                    SITE_SERIF,
                                    'mb-0.75 block text-[20px] leading-[1.2] font-normal text-balance text-[#141414] min-[901px]:text-[22px]',
                                )}
                            >
                                {title}
                            </b>{' '}
                            {text}
                        </p>
                    </li>
                ))}
            </ul>
        </div>
    );
}
