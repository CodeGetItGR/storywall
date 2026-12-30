import { useLocale } from 'next-intl';

import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import { PhoneScreen } from '@/components/site/socialFeed/PhoneScreen';
import type { Locale } from '@/i18n/config';
import { LANDINGS } from '@/lib/site/motion/socialFeed/rsvp';
import { siteScreen } from '@/lib/site/screens';
import { cn } from '@/lib/utils';

// The totals of the host's guest list, and how each one grows with the answers. `values`: what it shows before the
// first change and after each one.
const TOTALS = [
    { name: 'replies', className: 'top-[48.7cqw] left-[4.1cqw]', changes: LANDINGS, values: [16, 17, 18, 19, 20, 21] },
    { name: 'people', className: 'top-[48.7cqw] left-[50cqw]', changes: LANDINGS.slice(0, 4), values: [57, 59, 60, 63, 64] },
    { name: 'adults', className: 'top-[68.7cqw] left-[4.1cqw]', changes: LANDINGS.slice(0, 4), values: [41, 43, 44, 46, 47] },
    { name: 'children', className: 'top-[68.7cqw] left-[50cqw]', changes: [LANDINGS[2]], values: [16, 17] },
];
const PEOPLE_ADDED = [2, 1, 3, 1];

// The totals: they count up with every answer that lands.
export function RsvpTotalsPhone({ alt }: { alt: string }) {
    return (
        <PhoneScreen alt={alt} screen={siteScreen('rsvp-guest-list', useLocale() as Locale)}>
            {TOTALS.map(({ name, className, changes, values }) => (
                <div className={cn('absolute h-[20cqw] w-[45.9cqw]', className)} key={name}>
                    <FeedLoop className="absolute inset-0 bg-[rgba(34,190,130,.2)]" play={['numberFlash', changes]} />
                    <div className="absolute top-[3.6cqw] left-1/2 grid h-[8.2cqw] w-[13cqw] -translate-x-1/2 place-items-center bg-white text-[6.3cqw] leading-none font-extrabold text-[#161616]">
                        {values.map((value, index) => (
                            <FeedLoop
                                as="span"
                                className="relative col-start-1 row-start-1"
                                key={value}
                                play={['numberStep', index === 0 ? null : changes[index - 1], changes[index] ?? null]}
                            >
                                {value}
                                {index > 0 && (
                                    <FeedLoop as="span" className="absolute inset-0 text-[#12a56f]" play={['numberGlow', changes[index - 1]]}>
                                        {value}
                                    </FeedLoop>
                                )}
                            </FeedLoop>
                        ))}
                    </div>
                </div>
            ))}
            {/* How many more people */}
            {PEOPLE_ADDED.map((added, index) => (
                <FeedLoop
                    className="absolute top-[50.8cqw] left-[80cqw] grid h-[6.2cqw] w-[10.6cqw] place-items-center rounded-full bg-[#1fb27c] text-[4.3cqw] leading-none font-bold text-white"
                    key={LANDINGS[index]}
                    play={['plusOne', LANDINGS[index]]}
                >
                    +{added}
                </FeedLoop>
            ))}
        </PhoneScreen>
    );
}
