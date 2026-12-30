import { useTranslations } from 'next-intl';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { DownloadBook } from '@/components/site/socialFeed/DownloadBook';
import { DownloadFolder } from '@/components/site/socialFeed/DownloadFolder';
import { FeedScene } from '@/components/site/socialFeed/FeedMotion';
import { cn } from '@/lib/utils';

// What stays with the host after the event.
export function HostDownloads() {
    const t = useTranslations('SiteSocialFeed.host.downloads');

    return (
        <div className="@container mx-3 mt-3.5 mb-0 overflow-hidden rounded-[30px] bg-[linear-gradient(160deg,#fde4e6,#feeadb_60%,#fdf0e0)] px-0 pt-11.5 pb-10.5 min-[901px]:mx-0 min-[901px]:mt-4.5 min-[901px]:mb-0 min-[901px]:rounded-[36px] min-[901px]:px-0 min-[901px]:pt-15 min-[901px]:pb-12.5">
            <div className="px-6 py-0 text-center">
                <h3
                    className={cn(
                        SITE_SERIF,
                        'mx-0 mt-0 mb-3 text-[36px] leading-[1.1] font-normal tracking-[-.01em] text-balance min-[901px]:text-[50px]',
                    )}
                >
                    {t('title')}
                </h3>
                <p className="mx-auto my-0 max-w-130 text-[18px] leading-[1.5] text-balance text-[#444] min-[901px]:text-[19px]">{t('text')}</p>
            </div>
            {/* The photos in a folder, the wishes in a book */}
            <FeedScene aria-label={t('pictureLabel')} className="relative h-[166cqw] min-[901px]:h-[44cqw]" phoneRate={1.4} rate={1.2} role="img">
                <DownloadFolder />
                <DownloadBook />
            </FeedScene>
            {/* What it comes with */}
            <ul className="mx-0 mt-8.5 mb-0 grid grid-cols-1 gap-5.5 px-6 py-0 text-center text-[17px] leading-[1.45] text-[#4a4a4a] min-[901px]:mx-0 min-[901px]:mt-2.5 min-[901px]:mb-0 min-[901px]:grid-cols-3 min-[901px]:gap-8 min-[901px]:px-14 min-[901px]:py-0 min-[901px]:text-left min-[901px]:text-[16.5px]">
                {(t.raw('items') as { title: string; text: string }[]).map(({ title, text }) => (
                    <li key={title}>
                        <b className={cn(SITE_SERIF, 'mb-1.25 block text-[25px] leading-[1.2] font-normal text-[#141414] min-[901px]:text-[23px]')}>
                            {title}
                        </b>
                        {text}
                    </li>
                ))}
            </ul>
        </div>
    );
}
