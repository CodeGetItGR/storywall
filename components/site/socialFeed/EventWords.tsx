import { useTranslations } from 'next-intl';

import { SiteButton } from '@/components/site/shared/SiteButton';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { LineDrawing, POINT_DRAWINGS } from '@/components/site/socialFeed/eventDrawings';
import type { EventSample } from '@/lib/site/socialFeed/eventSamples';
import { cn } from '@/lib/utils';

// What the event gets, and the way to its own page. `href`: null until that page is open.
export function EventWords({ event, href }: { event: EventSample; href: string | null }) {
    const t = useTranslations(`SiteSocialFeed.events.items.${event.key}`);

    return (
        <>
            <h3
                className={cn(
                    SITE_SERIF,
                    'mx-0 mt-0 mb-3.5 text-[46px] leading-[1.05] font-normal tracking-[-.01em] min-[901px]:mx-0 min-[901px]:mt-0 min-[901px]:mb-4.5 min-[901px]:text-[64px] min-[901px]:max-[1081px]:text-[46px]',
                )}
            >
                {t('title')}
            </h3>
            <p className="mx-auto mt-0 mb-5.5 max-w-112.5 text-[18px] leading-[1.5] text-pretty text-[#444] min-[901px]:mx-0 min-[901px]:mt-0 min-[901px]:mb-6 min-[901px]:text-[20px] min-[901px]:max-[1081px]:text-[18px]">
                {t('text')}
            </p>
            <ul
                className={cn(
                    'mx-auto mt-0 mb-6.5 grid w-fit gap-3 text-left min-[901px]:mx-0 min-[901px]:mt-0 min-[901px]:mb-7.5 min-[901px]:w-auto min-[901px]:gap-3.25',
                    event.tones,
                )}
            >
                {(t.raw('points') as string[]).map((point, index) => (
                    <li
                        className="flex items-center gap-3 text-[16.5px] leading-[1.3] text-[#2b2725] min-[901px]:gap-3.5 min-[901px]:text-[18px]"
                        key={point}
                    >
                        <LineDrawing
                            className="size-9.5 flex-none overflow-visible rounded-[13px] bg-[linear-gradient(140deg,var(--a),var(--b))] p-2 min-[901px]:size-10.5 min-[901px]:rounded-[14px] min-[901px]:p-2.25"
                            stroke="#fff"
                            strokeWidth="1.9"
                        >
                            {POINT_DRAWINGS[event.points[index]]}
                        </LineDrawing>
                        {point}
                    </li>
                ))}
            </ul>
            {href && (
                <SiteButton
                    arrow
                    className="mt-auto self-center min-[901px]:mt-0 min-[901px]:self-auto"
                    href={href}
                    size="product"
                    variant="secondary"
                >
                    {t('link')}
                </SiteButton>
            )}
        </>
    );
}
