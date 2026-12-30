import { useTranslations } from 'next-intl';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { CountUp } from '@/components/site/socialFeed/CountUp';
import { FeedLoop, FeedScene } from '@/components/site/socialFeed/FeedMotion';
import { cn } from '@/lib/utils';

// One wedding's numbers, counting up.
export function QrExample() {
    const t = useTranslations('SiteSocialFeed.qr.with.example');
    const counts = t.raw('counts') as { number: string; of: string }[];

    return (
        <FeedScene className="mt-8 px-5 py-0 text-center min-[901px]:mt-4 min-[901px]:p-0" phoneRate={1.4} rate={1.2}>
            <p
                className={cn(
                    SITE_SERIF,
                    'mx-0 mt-0 mb-6.5 text-[24px] leading-[1.35] font-normal min-[901px]:mx-0 min-[901px]:mt-0 min-[901px]:mb-3.5 min-[901px]:leading-[1.2]',
                )}
            >
                {t('title')}{' '}
                <span
                    aria-hidden="true"
                    className="ml-2 inline-flex items-center gap-1.75 rounded-full bg-white pt-1 pr-3 pb-1.25 pl-2.5 align-[4px] [font-family:'Source_Sans_3',sans-serif] text-[14px] leading-[1.2] font-bold text-[#d9304a]"
                >
                    <span className="relative size-2.25">
                        <FeedLoop as="span" className="absolute inset-0 rounded-full bg-[#f0384d]" play="LIVE_PULSE" />
                        <span className="absolute inset-0 rounded-full bg-[#f0384d]" />
                    </span>
                    {t('live')}
                </span>
            </p>
            <ul className="grid grid-cols-2 justify-center gap-x-3 gap-y-8.5 text-[16px] text-[#444] min-[901px]:flex min-[901px]:gap-16.5">
                {counts.map(({ number, of }, index) => (
                    <li key={of}>
                        <CountUp index={index} number={number} />
                        {of}
                    </li>
                ))}
            </ul>
        </FeedScene>
    );
}
