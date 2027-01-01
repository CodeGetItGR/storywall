'use client';

import { useTranslations } from 'next-intl';
import type { ChangeEvent } from 'react';

type GuestSliderProps = {
    // The numbers of guests on sale, from the smallest.
    stops: readonly number[];
    value: number;
    // The heading it answers.
    labelledBy: string;
    onChangeAction: (guests: number) => void;
};

// How many guests: a slider that stops only at the numbers on sale, with the picked one above it.
export function GuestSlider({ stops, value, labelledBy, onChangeAction }: GuestSliderProps) {
    const t = useTranslations('PlanNames');
    const index = Math.max(0, stops.indexOf(value));
    const picked = t('guests', { count: stops[index] });

    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        onChangeAction(stops[Number(event.target.value)]);
    }

    return (
        <div className="flex flex-col">
            {/* Picked. The slider says it when it is read out. */}
            <span aria-hidden="true" className="text-[17px] font-bold text-ink tabular-nums">
                {picked}
            </span>
            {/* Slider */}
            <input
                type="range"
                min={0}
                max={stops.length - 1}
                step={1}
                value={index}
                aria-labelledby={labelledBy}
                aria-valuetext={picked}
                onChange={handleChange}
                className="h-11 w-full cursor-pointer rounded-full accent-ink focus-ring"
            />
            {/* Ends */}
            <span aria-hidden="true" className="flex justify-between text-[13px] text-[#6f6257] tabular-nums">
                <span>{stops[0]}</span>
                <span>{stops[stops.length - 1]}</span>
            </span>
        </div>
    );
}
