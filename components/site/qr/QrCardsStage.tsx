'use client';

import { QrCardPhone } from '@/components/site/qr/QrCardPhone';
import { QrCardPicker } from '@/components/site/qr/QrCardPicker';
import { QrCardSheet } from '@/components/site/qr/QrCardSheet';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { useQrCards } from '@/hooks/useQrCards';
import type { Locale } from '@/i18n/config';
import { QR_CARD_DESIGNS, type QrCardKey } from '@/lib/site/qr';
import { cn } from '@/lib/utils';

export type QrCardsWords = {
    a5: string;
    a6: string;
    designs: Record<QrCardKey, string>;
    next: string;
    page: string;
    picks: Record<QrCardKey, string>;
    previous: string;
};

const PAPER = 'relative isolate aspect-[520/740] w-full overflow-hidden rounded-[1cqw] bg-white';

// The same code on a large card, a small one and a guest's phone, all in the picked design.
export function QrCardsStage({ locale, words }: { locale: Locale; words: QrCardsWords }) {
    const { sceneRef, current, previous, turn, pick, step } = useQrCards(QR_CARD_DESIGNS.length);
    const sheet = { alts: words.designs, current, locale, previous };

    return (
        <>
            {/* Cards and phone */}
            <div className="[container-type:inline-size] mx-auto max-w-225">
                <div className="relative isolate aspect-[100/85] min-[901px]:aspect-[100/59]" ref={sceneRef}>
                    <div
                        aria-hidden="true"
                        className="absolute inset-x-[6cqw] top-[8cqw] -z-1 h-[64cqw] rounded-[50%] bg-[linear-gradient(100deg,#8fd8c6_0%,#ffd79f_55%,#ffc198_100%)] opacity-72 blur-[7cqw] min-[901px]:top-[3cqw] min-[901px]:right-[4cqw] min-[901px]:left-[5cqw] min-[901px]:h-[49cqw]"
                    />
                    <figure className="absolute top-0 left-[3.5cqw] w-[50cqw] min-[901px]:left-[17cqw] min-[901px]:w-[35cqw]">
                        <div
                            className={cn(
                                PAPER,
                                'shadow-[0_2px_5px_rgba(80,60,40,.14),0_18px_28px_-10px_rgba(80,60,40,.34),0_46px_70px_-30px_rgba(80,60,40,.55)]',
                            )}
                        >
                            <QrCardSheet {...sheet} sizes="(max-width: 900px) 50vw, 310px" />
                        </div>
                        <PaperSize className="w-[33cqw] min-[901px]:w-[23.5cqw]" name="A5" size={words.a5} />
                    </figure>
                    <figure className="absolute top-[23.55cqw] left-[39.3cqw] z-2 w-[35cqw] min-[901px]:top-[16cqw] min-[901px]:left-[42.4cqw] min-[901px]:w-[25cqw]">
                        <div
                            className={cn(
                                PAPER,
                                'shadow-[-10px_6px_26px_-6px_rgba(70,50,35,.34),0_2px_5px_rgba(80,60,40,.16),0_40px_60px_-26px_rgba(70,50,35,.62)]',
                            )}
                        >
                            <QrCardSheet {...sheet} sizes="(max-width: 900px) 50vw, 310px" />
                        </div>
                        <PaperSize className="w-[23cqw] min-[901px]:w-[16.5cqw]" name="A6" size={words.a6} />
                    </figure>
                    <QrCardPhone {...sheet} pageAlt={words.page} turn={turn} />
                </div>
            </div>
            {/* Designs */}
            <QrCardPicker alts={words.designs} current={current} labels={words} locale={locale} onPick={pick} onStep={step} />
        </>
    );
}

// A paper size under its card, with a measuring line.
function PaperSize({ className, name, size }: { className: string; name: string; size: string }) {
    return (
        <figcaption
            className={cn(
                "absolute top-[calc(100%+10px)] left-0 border-t-[1.5px] border-[#b9a99a] pt-1.75 text-center whitespace-nowrap before:absolute before:-top-1.5 before:left-0 before:h-2.5 before:w-[1.5px] before:bg-[#b9a99a] before:content-[''] after:absolute after:-top-1.5 after:right-0 after:h-2.5 after:w-[1.5px] after:bg-[#b9a99a] after:content-[''] min-[901px]:top-[calc(100%+13px)] min-[901px]:pt-2.25",
                className,
            )}
        >
            <b className={cn(SITE_SERIF, 'text-[19px] leading-none font-normal min-[901px]:text-[23px]')}>{name}</b>
            <small className="ml-2.25 text-[13.5px] leading-none text-[#6b625c] max-[900px]:hidden">{size}</small>
        </figcaption>
    );
}
