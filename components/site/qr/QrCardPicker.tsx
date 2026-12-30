'use client';

import { type MouseEvent, useCallback } from 'react';

import { QrCardFace } from '@/components/site/qr/QrCardFace';
import type { Locale } from '@/i18n/config';
import { QR_CARD_DESIGNS, type QrCardKey } from '@/lib/site/qr';
import { cn } from '@/lib/utils';

type QrCardPickerProps = {
    alts: Record<QrCardKey, string>;
    current: number;
    labels: { next: string; picks: Record<QrCardKey, string>; previous: string };
    locale: Locale;
    onPick: (index: number) => void;
    onStep: (by: 1 | -1) => void;
};

const FOCUS = 'cursor-pointer outline-offset-4 outline-[#7a5fe0] focus-visible:outline-3';

// The five designs as small cards, with an arrow on each side.
export function QrCardPicker({ alts, current, labels, locale, onPick, onStep }: QrCardPickerProps) {
    const handlePick = useCallback((event: MouseEvent<HTMLButtonElement>) => onPick(Number(event.currentTarget.dataset.index)), [onPick]);
    const handlePrevious = useCallback(() => onStep(-1), [onStep]);
    const handleNext = useCallback(() => onStep(1), [onStep]);

    return (
        <div className="mt-9.5 flex items-center justify-center gap-2.25 min-[901px]:mt-11.5 min-[901px]:gap-4">
            <Arrow label={labels.previous} path="M15 5l-7 7 7 7" onClick={handlePrevious} />
            {QR_CARD_DESIGNS.map((design, index) => (
                <button
                    aria-label={labels.picks[design.key]}
                    aria-pressed={index === current}
                    className={cn(
                        'relative w-10.25 flex-none overflow-hidden rounded-[6px] bg-white transition-[translate,scale,opacity,box-shadow] duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] motion-reduce:transition-none min-[901px]:w-18.5 min-[901px]:rounded-[8px]',
                        FOCUS,
                        index === current
                            ? '-translate-y-1.5 scale-108 shadow-[0_0_0_3px_#fff,0_0_0_6px_#ff8a72,0_18px_24px_-12px_rgba(90,60,40,.55)]'
                            : 'opacity-72 shadow-[0_10px_18px_-12px_rgba(90,60,40,.6)] hover:-translate-y-0.75 hover:opacity-100',
                    )}
                    data-index={index}
                    key={design.key}
                    type="button"
                    onClick={handlePick}
                >
                    <QrCardFace alt={alts[design.key]} design={design} locale={locale} sizes="80px" />
                </button>
            ))}
            <Arrow label={labels.next} path="M9 5l7 7-7 7" onClick={handleNext} />
        </div>
    );
}

function Arrow({ label, path, onClick }: { label: string; path: string; onClick: () => void }) {
    return (
        <button
            aria-label={label}
            className={cn(
                'relative grid size-7.5 flex-none place-items-center rounded-full bg-white shadow-[0_10px_20px_-12px_rgba(60,60,50,.6)] min-[901px]:size-11',
                FOCUS,
            )}
            type="button"
            onClick={onClick}
        >
            <svg
                aria-hidden="true"
                className="size-4 fill-none stroke-[#141414] stroke-[2.2] [stroke-linecap:round] [stroke-linejoin:round] min-[901px]:size-5"
                viewBox="0 0 24 24"
            >
                <path d={path} />
            </svg>
        </button>
    );
}
