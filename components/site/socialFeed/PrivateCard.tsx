import { useTranslations } from 'next-intl';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { FeedTile } from '@/components/site/socialFeed/FeedTile';
import { cn } from '@/lib/utils';

// Only guests see it.
export function PrivateCard() {
    const t = useTranslations('SiteSocialFeed.feed.private');

    return (
        <div className="group/tile flex items-center justify-start gap-3.75 rounded-[24px] bg-[#f3f3f5] px-4 py-6.5 shadow-none min-[901px]:justify-center min-[901px]:gap-6 min-[901px]:rounded-[26px] min-[901px]:px-7 min-[901px]:py-9">
            <FeedTile
                className="size-16 rounded-[21px] min-[901px]:size-19.5 min-[901px]:rounded-[25px]"
                icon="private"
                iconClassName="size-8.5 min-[901px]:size-9"
            />
            <div>
                <h3 className={cn(SITE_SERIF, 'text-[31px] leading-[1.2] font-normal min-[901px]:text-[42px]')}>{t('title')}</h3>
                <p className="mx-0 mt-1.25 mb-0 text-[17px] leading-[1.4] text-balance text-[#4a4a4a] min-[901px]:mx-0 min-[901px]:mt-1.75 min-[901px]:mb-0 min-[901px]:text-[20px]">
                    {t('text')}
                </p>
            </div>
        </div>
    );
}
