'use client';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { QrCardSheet, type QrCardSheetProps } from '@/components/site/qr/QrCardSheet';
import { Appear } from '@/components/site/shared/motion/Appear';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import { CARD_ADDRESS, CARD_FINDER, CARD_PAGE, CARD_PAGE_FADE, CARD_PAGE_WINDOW, CARD_PHONE_IN, CARD_SCAN } from '@/lib/site/motion/qr';
import { siteScreen } from '@/lib/site/screens';

type QrCardPhoneProps = Omit<QrCardSheetProps, 'className' | 'sizes'> & { pageAlt: string; turn: number };

// The phone in front of the cards: its camera on the picked card, the code found, the page open. Starts over with
// every design.
export function QrCardPhone({ pageAlt, turn, ...sheet }: QrCardPhoneProps) {
    const page = siteScreen('qr-choices', sheet.locale);

    return (
        <Appear
            aria-hidden="true"
            className="absolute top-[12.4cqw] left-[64.3cqw] z-4 aspect-[206/417] w-[31.16cqw] min-[901px]:top-[7.68cqw] min-[901px]:left-[60.48cqw] min-[901px]:w-[22.55cqw]"
            move={CARD_PHONE_IN}
        >
            <div className="[container-type:inline-size] size-full">
                {/* Frame */}
                <div className="size-full rounded-[16.5cqw] bg-[#15131a] p-[2.9cqw] shadow-[0_34px_60px_-28px_rgba(50,40,50,.7),0_0_0_2px_#cfd0da]">
                    <SiteMotion className="relative isolate size-full overflow-hidden rounded-[14.1cqw] bg-[#2a2730]" key={turn}>
                        {/* Camera */}
                        <QrCardSheet
                            {...sheet}
                            className="inset-x-[-32%] top-1/2 bottom-auto -mt-[111%] aspect-[520/740]"
                            sizes="(max-width: 900px) 50vw, 310px"
                        />
                        <Loop className="absolute top-1/2 left-[11%] z-3 -mt-[39%] aspect-square w-[78%]" move={CARD_FINDER}>
                            <svg
                                className="size-full overflow-visible fill-none stroke-[#2fd673] stroke-5 drop-shadow-[0_0_4px_rgba(34,197,94,.8)] [stroke-linecap:round]"
                                viewBox="0 0 100 100"
                            >
                                <path d="M3 24V12Q3 3 12 3H24M76 3H88Q97 3 97 12V24M97 76V88Q97 97 88 97H76M24 97H12Q3 97 3 88V76" />
                            </svg>
                        </Loop>
                        <Loop
                            className="absolute top-1/2 left-[15%] z-3 h-0.75 w-[70%] rounded-[3px] bg-[#2fd673] shadow-[0_0_10px_2px_rgba(47,214,115,.7)] [--reach:31cqw]"
                            move={CARD_SCAN}
                        />
                        <Loop
                            className="absolute top-1/2 left-1/2 z-3 mt-[47%] rounded-full bg-[#ffd23f] px-2 py-1 text-[10.5px] leading-[1.1] font-bold whitespace-nowrap text-[#141414] min-[901px]:px-3.25 min-[901px]:py-1.5 min-[901px]:text-[13px]"
                            move={CARD_ADDRESS}
                        >
                            storywall.gr
                        </Loop>
                        {/* The page it opens */}
                        <Loop className="absolute inset-0 z-4" move={CARD_PAGE_FADE}>
                            <Loop className="absolute inset-0 overflow-hidden rounded-[14.1cqw]" move={CARD_PAGE_WINDOW}>
                                <Loop className="absolute inset-0" move={CARD_PAGE}>
                                    <ProtectedImage
                                        alt={pageAlt}
                                        className="size-full object-cover object-top"
                                        height={page.height}
                                        loading="lazy"
                                        sizes="(max-width: 900px) 30vw, 195px"
                                        src={page.src}
                                        width={page.width}
                                    />
                                </Loop>
                            </Loop>
                        </Loop>
                    </SiteMotion>
                </div>
            </div>
        </Appear>
    );
}
