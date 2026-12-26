'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { FeedSectionColorField } from '@/components/feed/edit/FeedSectionColorField';

export type FeedSectionBackground = {
    color: string | undefined;
    onColor: (color: string | undefined) => void;
};

type FeedSectionBackgroundFieldsProps = FeedSectionBackground & { themeColors: readonly string[] };

// A Save my date section's own background colour, held until Save. The feed has no photo backgrounds (KAN-327).
export function FeedSectionBackgroundFields({ color, themeColors, onColor }: FeedSectionBackgroundFieldsProps) {
    const tFeed = useTranslations('FeedEditor');
    const colorId = useId();

    return (
        // Background colour
        <div className="flex flex-col gap-1.5">
            <span id={colorId} className="text-[13px] leading-tight">
                {tFeed('background.color')}
            </span>
            <FeedSectionColorField value={color} themeColors={themeColors} labelledBy={colorId} onChange={onColor} />
        </div>
    );
}
