'use client';

import { type QrDayStep, QrDayStepItem } from '@/components/site/qr/QrDayStepItem';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import { DAY_LINE_ACROSS, DAY_LINE_DOWN } from '@/lib/site/motion/qr';
import type { QrDayTab } from '@/lib/site/qr';
import { qrDayPicture } from '@/lib/site/qr';

// Five moments on a line: across the page on a computer, down it on a phone.
export function QrDaySteps({ isShown, steps, tab }: { isShown: boolean; steps: QrDayStep[]; tab: QrDayTab }) {
    return (
        <SiteMotion className="relative mx-auto max-w-230 pl-8.5 min-[901px]:pl-0" isActive={isShown}>
            {/* Line */}
            <div
                aria-hidden="true"
                className="absolute inset-x-0 top-51.5 h-1 rounded-[9px] bg-[repeating-linear-gradient(90deg,#f0a590_0_10px,transparent_10px_18px)] max-[900px]:hidden"
            >
                <Loop
                    className="size-full origin-left rounded-[9px] bg-[linear-gradient(90deg,#8f7bf2,#ff7480_55%,#ffab57)]"
                    move={DAY_LINE_ACROSS}
                />
            </div>
            <div
                aria-hidden="true"
                className="absolute top-15.5 bottom-16.5 left-2.75 w-1 rounded-[9px] bg-[repeating-linear-gradient(180deg,#f0a590_0_10px,transparent_10px_18px)] min-[901px]:hidden"
            >
                <Loop className="size-full origin-top rounded-[9px] bg-[linear-gradient(180deg,#8f7bf2,#ff7480_55%,#ffab57)]" move={DAY_LINE_DOWN} />
            </div>
            {/* Moments */}
            <ol className="min-[901px]:grid min-[901px]:grid-cols-5">
                {steps.map((step, index) => (
                    <QrDayStepItem index={index} key={step.title} src={qrDayPicture(tab, index)} step={step} />
                ))}
            </ol>
        </SiteMotion>
    );
}
