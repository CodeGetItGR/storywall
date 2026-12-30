import { useTranslations } from 'next-intl';

import { SiteGradient, SiteHeadingParts, SiteSectionHead } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { FeedTile, type FeedTileIcon } from '@/components/site/socialFeed/FeedTile';
import { HostDownloads } from '@/components/site/socialFeed/HostDownloads';
import { HostPanel } from '@/components/site/socialFeed/HostPanel';
import { cn } from '@/lib/utils';

const ICONS: FeedTileIcon[] = ['coHost', 'remove', 'members'];

// The host decides who is in, and keeps everything afterwards.
export function HostSection() {
    const t = useTranslations('SiteSocialFeed.host');

    return (
        <section
            className="mx-auto my-0 w-full px-0 pt-5 pb-16 min-[901px]:w-[min(1048px,100%_-_32px)] min-[901px]:pt-9 min-[901px]:pb-22.5"
            id="diorganotis"
        >
            {/* Heading */}
            <SiteSectionHead
                className="[&_h2]:text-[min(36px,9vw)] [&_h2]:min-[901px]:text-[clamp(36px,4.4vw,56px)]"
                size="product"
                title={
                    <SiteHeadingParts>
                        {t.rich('title', { g: (chunks) => <SiteGradient className="inline-block">{chunks}</SiteGradient> })}
                    </SiteHeadingParts>
                }
            />
            {/* In control */}
            <div className="relative mx-3 my-0 flex h-auto grid-cols-[500px_minmax(0,1fr)] flex-col items-stretch gap-9 overflow-hidden rounded-[30px] bg-[linear-gradient(135deg,#def3ec,#e6f0fb)] px-0 pt-10.5 pb-0 min-[901px]:m-0 min-[901px]:grid min-[901px]:h-140 min-[901px]:flex-row min-[901px]:items-center min-[901px]:gap-7.5 min-[901px]:rounded-[36px] min-[901px]:py-0 min-[901px]:pr-14 min-[901px]:pl-0 min-[901px]:max-[1081px]:grid-cols-[460px_minmax(0,1fr)] min-[901px]:max-[1081px]:gap-3.5 min-[901px]:max-[1081px]:py-0 min-[901px]:max-[1081px]:pr-8.5 min-[901px]:max-[1081px]:pl-0">
                <HostPanel />
                <div className="-order-1 px-5.5 py-0 min-[901px]:order-0 min-[901px]:p-0">
                    <h3
                        className={cn(
                            SITE_SERIF,
                            'mx-0 mt-0 mb-7 text-center text-[36px] leading-[1.1] font-normal tracking-[-.01em] text-balance min-[901px]:mx-0 min-[901px]:mt-0 min-[901px]:mb-7.5 min-[901px]:text-left min-[901px]:text-[44px] min-[901px]:max-[1081px]:text-[38px]',
                        )}
                    >
                        {t('control.title')}
                    </h3>
                    <ul className="grid gap-5.5 min-[901px]:gap-6">
                        {(t.raw('control.items') as { title: string; text: string }[]).map(({ title, text }, index) => (
                            <li className="flex items-center gap-3.75 min-[901px]:gap-4.5" key={title}>
                                <FeedTile icon={ICONS[index]} iconClassName="size-8.5" />
                                <div>
                                    <b className={cn(SITE_SERIF, 'text-[21px] leading-[1.2] font-normal min-[901px]:text-[22px]')}>{title}</b>
                                    <p className="mx-0 mt-0.75 mb-0 text-[16px] leading-[1.4] text-[#4a4a4a] min-[901px]:text-[16.5px]">{text}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            <HostDownloads />
        </section>
    );
}
