import type { ReactNode } from 'react';

import { PhoneScene } from '@/components/site/invitation/PhoneScene';
import type { InvitationText } from '@/components/site/invitation/richText';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import type { Locale } from '@/i18n/config';
import { screenPlace } from '@/lib/site/invitationPage';
import { REPLY } from '@/lib/site/motion/invitation';
import { siteScreen } from '@/lib/site/screens';

const SIZES = '(min-width: 901px) 322px, 33vw';

// The numbers one reply earlier. The captured screen shows the end: 21, 64, 47 and 17. Their places differ by language.
const OLD_NUMBERS = [20, 62, 45, 17];
const NUMBERS: Record<Locale, { left: number[]; top: number }> = {
    el: { left: [96, 380, 728, 966], top: 686 },
    en: { left: [96, 392, 709, 929], top: 623 },
};
// How far down the list is scrolled: the guest whose message the form shows lands in the same place in both languages.
const LIST_FROM: Record<Locale, string> = { el: '[&_img]:object-[0_-331.7cqw]', en: '[&_img]:object-[0_-307.9cqw]' };

// A guest fills in the form, the reply reaches the host's list, and the totals go up. The screens show how it ends;
// everything drawn over them is gone by then. Places are the captured screens' own pixels.
export function RsvpPhones({ locale, t }: { locale: Locale; t: InvitationText }) {
    const replies = siteScreen('rsvp-replies', locale);
    const { left, top } = NUMBERS[locale];

    return (
        <div className="relative -mx-4 mt-7.5 flex justify-center overflow-hidden bg-[linear-gradient(120deg,#c9ece6_0%,#dff3ec_45%,#f4f6dc_100%)] pt-11 min-[601px]:mx-0 min-[601px]:rounded-[32px] min-[901px]:mt-11.5 min-[901px]:px-10 min-[901px]:pt-19">
            <span
                aria-hidden="true"
                className="absolute top-3.5 right-4 text-[64px] leading-none font-light tracking-[-.02em] text-white/90 min-[601px]:top-7 min-[601px]:right-10 min-[601px]:text-[clamp(80px,11vw,150px)]"
            >
                {t('rsvp.eyebrow')}
            </span>
            <SiteMotion className="[container-type:inline-size] pointer-events-none relative aspect-[1742/1026] w-full max-w-250 translate-x-[5%] min-[601px]:translate-x-[4.3%]">
                {/* The host's numbers */}
                <PhoneScene alt={t('rsvp.phones.numbersAlt')} className="top-[19.2cqw] left-[61cqw] w-[30cqw]" screen={replies} sizes={SIZES}>
                    <div aria-hidden="true">
                        <Loop move={REPLY.oldNumbers}>
                            {OLD_NUMBERS.map((value, index) => (
                                <span
                                    className="absolute flex items-center bg-[#faf1e6] text-[5.1cqw] leading-none font-bold text-[#1b1a17]"
                                    key={value}
                                    style={screenPlace({ x: left[index], y: top, width: 80, height: 70 })}
                                >
                                    {value}
                                </span>
                            ))}
                        </Loop>
                        <Loop
                            className="absolute rounded-[4cqw] bg-[#23c088]"
                            move={REPLY.numbersFlash}
                            style={screenPlace({ x: 48, y: top - 94, width: 1074, height: 208 })}
                        />
                        <Loop
                            className="absolute grid place-items-center rounded-full bg-[#23c088] text-[4.4cqw] leading-none font-bold text-white"
                            move={REPLY.plusTwo}
                            style={screenPlace({ x: 500, y: top - 14, width: 130, height: 80 })}
                        >
                            +2
                        </Loop>
                    </div>
                </PhoneScene>
                {/* The host's list */}
                <PhoneScene
                    alt={t('rsvp.phones.repliesAlt')}
                    className="top-[9.2cqw] left-[31.4cqw] w-[31cqw]"
                    phoneClassName={LIST_FROM[locale]}
                    screen={replies}
                    sizes={SIZES}
                >
                    <Loop
                        aria-hidden="true"
                        className="absolute bg-[#23c088]"
                        move={REPLY.listFlash}
                        style={screenPlace({ x: 0, y: 545, width: 1170, height: 268 })}
                    />
                </PhoneScene>
                {/* The guest's form */}
                <PhoneScene
                    alt={t('rsvp.phones.formAlt')}
                    className="top-[1.4cqw] left-[.6cqw] w-[33cqw]"
                    screen={siteScreen('rsvp-form', locale)}
                    sizes={SIZES}
                >
                    <div aria-hidden="true">
                        <Loop
                            className="absolute grid place-items-center rounded-full border-[.4cqw] border-[#efe6db] bg-white text-[4cqw] leading-none text-[#8b867e]"
                            move={REPLY.noAnswer}
                            style={screenPlace({ x: 82, y: 431, width: 494, height: 146 })}
                        >
                            {t('rsvp.phones.yes')}
                        </Loop>
                        <Loop
                            className="absolute grid place-items-center bg-[#faf1e6] text-[4cqw] leading-none font-medium text-[#1b1a17]"
                            move={REPLY.noAdult}
                            style={screenPlace({ x: 380, y: 760, width: 410, height: 78 })}
                        >
                            {t('rsvp.phones.adults')}
                        </Loop>
                        <Loop
                            className="absolute origin-right bg-[#faf1e6]"
                            move={REPLY.noMessage}
                            style={screenPlace({ x: 120, y: 1705, width: 960, height: 90 })}
                        />
                    </div>
                </PhoneScene>
                {/* The finger, and the reply travelling between the phones */}
                <div aria-hidden="true">
                    <Loop
                        className="absolute top-0 left-0 -mt-[1.6cqw] -ml-[1.6cqw] size-[3.2cqw] rounded-full border-[.2cqw] border-[#ff6f61]/80 bg-[#ff6f61]/28"
                        move={REPLY.finger}
                    />
                    <Loop className={TRAVELLER} move={REPLY.toList}>
                        <Tick />
                    </Loop>
                    <Loop className={TRAVELLER} move={REPLY.toNumbers}>
                        <Tick />
                    </Loop>
                </div>
            </SiteMotion>
        </div>
    );
}

const TRAVELLER =
    'absolute top-0 left-0 -mt-[1.6cqw] -ml-[1.6cqw] grid size-[3.2cqw] place-items-center rounded-full border-[.25cqw] border-[#23c088] bg-white text-[#17a673]';

function Tick(): ReactNode {
    return (
        <svg
            className="size-[60%]"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="4"
            viewBox="0 0 24 24"
        >
            <path d="M4 13l5 5L20 6" />
        </svg>
    );
}
