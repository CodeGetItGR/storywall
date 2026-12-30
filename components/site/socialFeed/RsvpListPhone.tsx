import { useLocale } from 'next-intl';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import { PHONE_SCREEN_SIZES, PhoneScreen } from '@/components/site/socialFeed/PhoneScreen';
import type { Locale } from '@/i18n/config';
import { LANDINGS } from '@/lib/site/motion/socialFeed/rsvp';
import { siteScreen } from '@/lib/site/screens';

// The app's own pixels, 390 to the screen's width.
const SCREEN_WIDTH = 390;
const cqw = (pixels: number) => `${(pixels / SCREEN_WIDTH) * 100}cqw`;

// The first four rows of the guest list, and where "Coming" stands in each, from the list's heading down.
const ROWS = [
    { top: 138, height: 88 },
    { top: 226, height: 88 },
    { top: 314, height: 61 },
    { top: 375, height: 60 },
];
const CHIP = { left: 297, top: 9, width: 80, height: 28 };

// The host's guest list: each "Yes" that lands lights up a row and its answer pops up.
export function RsvpListPhone({ alt }: { alt: string }) {
    const screen = siteScreen('rsvp-replies', useLocale() as Locale);
    const list = screen.stops.find((stop) => stop.name === 'guests')?.at ?? 0;
    const listTop = (list * screen.height * SCREEN_WIDTH) / screen.width;

    return (
        <PhoneScreen alt={alt} from={list} screen={screen}>
            {ROWS.map(({ top, height }, index) => (
                <div className="absolute inset-x-0" key={top} style={{ top: cqw(top), height: cqw(height) }}>
                    {/* Its answer, cut from the same screen */}
                    <div
                        className="absolute bg-white"
                        style={{ left: cqw(CHIP.left), top: cqw(CHIP.top), width: cqw(CHIP.width), height: cqw(CHIP.height) }}
                    >
                        <FeedLoop className="relative size-full overflow-hidden" play={['chipPop', LANDINGS[index]]}>
                            <ProtectedImage
                                alt={alt}
                                className="absolute h-auto w-[100cqw] max-w-none"
                                height={screen.height}
                                loading="lazy"
                                sizes={PHONE_SCREEN_SIZES}
                                src={screen.src}
                                style={{ left: cqw(-CHIP.left), top: cqw(-(listTop + top + CHIP.top)) }}
                                width={screen.width}
                            />
                        </FeedLoop>
                    </div>
                    <FeedLoop
                        className="absolute inset-0 bg-[linear-gradient(90deg,rgba(40,195,135,0),rgba(40,195,135,.2))]"
                        play={['rowFlash', LANDINGS[index]]}
                    />
                </div>
            ))}
        </PhoneScreen>
    );
}
