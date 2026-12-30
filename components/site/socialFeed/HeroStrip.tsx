import { useTranslations } from 'next-intl';

import { SITE_FOCUS, SITE_SERIF } from '@/components/site/shared/siteStyles';
import { SlidingStrip } from '@/components/site/socialFeed/SlidingStrip';
import { cn } from '@/lib/utils';

// The event type of each name in the strip that can have its own page.
const EVENT_TYPES = ['WEDDING', null, 'BAPTISM', 'GENDER_REVEAL', null, null, null];
const NAME = 'text-[14.5px] leading-none font-bold text-[#141414] uppercase';

function Spark() {
    return (
        <svg aria-hidden="true" className="mx-5.5 my-0 size-3 flex-none" fill="#f6b199" viewBox="0 0 24 24">
            <path d="M12 2l2.2 7.3L21.5 12l-7.3 2.2L12 21.5l-2.2-7.3L2.5 12l7.3-2.7z" />
        </svg>
    );
}

// The kinds of event and what the feed does, sliding past. `hrefs`: each event type's own page; null until it is open.
export function HeroStrip({ hrefs }: { hrefs: Record<string, string | null> }) {
    const t = useTranslations('SiteSocialFeed.hero.strip');
    const occasions = t.raw('occasions') as string[];
    const features = t.raw('features') as string[];

    // The second set only follows the first one around.
    const set = (isCopy: boolean) => (
        <ul aria-hidden={isCopy || undefined} className="flex h-full flex-none items-center whitespace-nowrap">
            {occasions.map((occasion, index) => {
                const href = hrefs[EVENT_TYPES[index] ?? ''];
                return (
                    <li className="flex items-center" key={occasion}>
                        {href ? (
                            <a className={cn(NAME, SITE_FOCUS, 'hover:text-[#f26c6e]')} href={href} tabIndex={isCopy ? -1 : undefined}>
                                {occasion}
                            </a>
                        ) : (
                            <span className={NAME}>{occasion}</span>
                        )}
                        <Spark />
                        <span className={cn(SITE_SERIF, 'text-[16px] leading-none text-[#e8615f] italic')}>{features[index]}</span>
                        <Spark />
                    </li>
                );
            })}
        </ul>
    );

    return (
        <div
            aria-label={t('label')}
            className="absolute -bottom-6.25 left-1/2 z-2 flex h-12.5 w-[min(898px,100%_-_40px)] -translate-x-1/2 items-center justify-start rounded-full bg-white px-2 py-0 shadow-[0_22px_34px_-18px_rgba(60,40,20,.28),0_2px_6px_rgba(0,0,0,.04)] min-[901px]:-bottom-7.5 min-[901px]:h-14.5"
            role="group"
        >
            <div className="size-full overflow-hidden mask-[linear-gradient(90deg,transparent_0,#000_7%,#000_93%,transparent_100%)] motion-reduce:[scrollbar-width:none] motion-reduce:overflow-x-auto">
                <SlidingStrip className="flex h-full w-max" seconds={48}>
                    {set(false)}
                    {set(true)}
                </SlidingStrip>
            </div>
        </div>
    );
}
