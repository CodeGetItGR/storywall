'use client';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { DAY_DOT_COLOR_MOVES, DAY_DOT_MOVES, DAY_PHOTO_MOVES } from '@/lib/site/motion/qr';
import { cn } from '@/lib/utils';

export type QrDayStep = { alt: string; badge?: string; text: string; time: string; title: string };

// One moment: a guest's photo, its dot on the line, and what happens. Every second one hangs the other way round.
export function QrDayStepItem({ index, src, step }: { index: number; src: string; step: QrDayStep }) {
    const isTurned = index % 2 === 1;

    return (
        <li className="relative flex min-h-33 items-center gap-4 py-1.75 [--sc:1.04] [--up:-2px] min-[901px]:grid min-[901px]:min-h-0 min-[901px]:grid-rows-[188px_40px_188px] min-[901px]:items-stretch min-[901px]:gap-0 min-[901px]:py-0 min-[901px]:text-center min-[901px]:[--sc:1.07] min-[901px]:[--up:-12px]">
            {/* Photo */}
            <Loop
                className={cn(
                    'relative w-23.5 flex-none rounded-[7px] bg-white p-1 pb-3.25 shadow-[0_20px_32px_-18px_rgba(80,45,60,.55)] min-[901px]:mx-auto min-[901px]:w-37 min-[901px]:max-w-[96%] min-[901px]:p-1.5 min-[901px]:pb-4.5',
                    isTurned
                        ? '[--r:4deg] min-[901px]:row-start-3 min-[901px]:self-start'
                        : '[--r:-4deg] min-[901px]:row-start-1 min-[901px]:self-end',
                )}
                move={DAY_PHOTO_MOVES[index]}
            >
                {step.badge && (
                    <em className="absolute -top-4.25 left-1/2 z-2 -translate-x-1/2 -rotate-3 rounded-full bg-[linear-gradient(100deg,#ff7480,#ffab57)] px-2.25 py-1.5 text-[9.5px] leading-none font-bold whitespace-nowrap text-white not-italic shadow-[0_12px_20px_-10px_#ff7480] min-[901px]:-top-6.5 min-[901px]:px-3.25 min-[901px]:py-1.75 min-[901px]:text-[12px]">
                        {step.badge}
                    </em>
                )}
                <ProtectedImage
                    alt={step.alt}
                    className="aspect-square h-auto w-full rounded-[5px] object-cover"
                    height={424}
                    loading="lazy"
                    sizes="(max-width: 900px) 90px, 150px"
                    src={src}
                    width={424}
                />
            </Loop>
            {/* Dot */}
            <Loop
                aria-hidden="true"
                className="absolute top-1/2 -left-8 -mt-2.75 size-5.5 rounded-full bg-white p-1.25 shadow-[0_6px_14px_-4px_rgba(90,40,60,.45)] min-[901px]:top-49.25 min-[901px]:left-1/2 min-[901px]:mt-0 min-[901px]:-ml-2.75"
                move={DAY_DOT_MOVES[index]}
            >
                <div className="size-full rounded-full bg-[#f0b9ab]">
                    <Loop className="size-full rounded-full bg-[#ff6f7c]" move={DAY_DOT_COLOR_MOVES[index]} />
                </div>
            </Loop>
            {/* What happens */}
            <div className={cn('min-[901px]:px-1.5', isTurned ? 'min-[901px]:row-start-1 min-[901px]:self-end' : 'min-[901px]:row-start-3')}>
                <small className="block text-[14px] leading-none font-bold text-[#d9504f]">{step.time}</small>
                <h3
                    className={cn(
                        SITE_SERIF,
                        'mt-1 text-[20px] leading-[1.15] font-normal min-[901px]:mt-1.5 min-[901px]:text-[22px] min-[901px]:max-[1080px]:text-[21px]',
                    )}
                >
                    {step.title}
                </h3>
                <p className="mt-1 text-[14px] leading-[1.33] text-[#4a4541] min-[901px]:mt-1.5 min-[901px]:text-[14.5px] min-[901px]:leading-[1.42] min-[901px]:text-balance min-[901px]:max-[1080px]:text-[14px]">
                    {step.text}
                </p>
            </div>
        </li>
    );
}
