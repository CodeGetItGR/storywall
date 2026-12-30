import { PhoneScene } from '@/components/site/invitation/PhoneScene';
import type { InvitationText } from '@/components/site/invitation/richText';
import { Loop } from '@/components/site/shared/motion/Loop';
import type { Locale } from '@/i18n/config';
import { screenPlace } from '@/lib/site/invitationPage';
import { RSVP_COUNT } from '@/lib/site/motion/invitation';
import { siteScreen } from '@/lib/site/screens';

// The numbers before each reply came in, newest last. The captured screen shows the end: 21, 64, 47 and 17.
const BEFORE = [
    { move: RSVP_COUNT.first, numbers: [18, 59, 43, 16], replies: 15, guests: 59 },
    { move: RSVP_COUNT.second, numbers: [19, 61, 45, 16], replies: 16, guests: 61 },
    { move: RSVP_COUNT.third, numbers: [20, 61, 45, 16], replies: 16, guests: 61 },
];

// The screen starts this far down, so the numbers show on a phone cut off at the top.
const DROP = 372;
const number = (x: number, y: number) => screenPlace({ x: x - 120, y: y - 45 + DROP, width: 240, height: 90 });
const NUMBERS = [number(313, 655), number(851, 655), number(313, 889), number(851, 889)];
const LINE = screenPlace({ x: 40, y: 1250 + DROP, width: 900, height: 68 });
const TOTAL = screenPlace({ x: 584, y: 575 + DROP, width: 540, height: 228 });
const BADGE = screenPlace({ x: 950, y: 560 + DROP, width: 140, height: 80 });

// The guest list on a phone, its numbers climbing as replies come in.
export function RsvpCount({ locale, t }: { locale: Locale; t: InvitationText }) {
    return (
        <div className="pointer-events-none relative order-first -mt-5 mb-4.5 h-71.5 w-43.5 self-center min-[901px]:absolute min-[901px]:top-0 min-[901px]:right-4 min-[901px]:m-0 min-[901px]:w-37.5 min-[1061px]:right-8.25 min-[1061px]:w-43.5">
            <PhoneScene
                alt={t('features.rsvp.alt')}
                className="-top-20 w-full"
                phoneClassName="[&>div>div]:bg-white [&_img]:object-[0_30cqw]"
                screen={siteScreen('rsvp-guest-list', locale)}
                sizes="174px"
            >
                <div aria-hidden="true">
                    {BEFORE.map(({ guests, move, numbers, replies }) => (
                        <Loop key={replies + numbers[0]} move={move}>
                            {numbers.map((value, index) => (
                                <span
                                    className="absolute grid place-items-center bg-white text-[6.6cqw] leading-none font-extrabold text-[#1b1a17]"
                                    key={index}
                                    style={NUMBERS[index]}
                                >
                                    {value}
                                </span>
                            ))}
                            <span
                                className="absolute flex items-center bg-white text-[3.6cqw] leading-none font-bold whitespace-nowrap text-[#f5795f]"
                                style={LINE}
                            >
                                {t('features.rsvp.coming', { guests, replies })}
                            </span>
                        </Loop>
                    ))}
                    {/* A green flash, and how many were added */}
                    <Loop className="absolute rounded-[2cqw] border-[.8cqw] border-[#23c088]" move={RSVP_COUNT.ring} style={TOTAL} />
                    <Loop className={PLUS} move={RSVP_COUNT.plusTwo} style={BADGE}>
                        +2
                    </Loop>
                    <Loop className={PLUS} move={RSVP_COUNT.plusThree} style={BADGE}>
                        +3
                    </Loop>
                </div>
            </PhoneScene>
        </div>
    );
}

const PLUS = 'absolute grid place-items-center rounded-full bg-[#23c088] text-[4.6cqw] leading-none font-bold text-white';
