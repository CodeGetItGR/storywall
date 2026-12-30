'use client';

import { useRef } from 'react';

import { SITE_GRADIENT_TEXT, SITE_SERIF } from '@/components/site/shared/siteStyles';
import { useRotatingWord } from '@/hooks/useRotatingWord';
import { useSiteMotionStill } from '@/hooks/useSiteMotionStill';
import { useSiteOnScreen } from '@/hooks/useSiteOnScreen';
import { cn } from '@/lib/utils';

export function HeroWord({ words }: { words: readonly string[] }) {
    const ref = useRef<HTMLSpanElement>(null);
    const isOnScreen = useSiteOnScreen(ref);
    const still = useSiteMotionStill();
    const { isLeaving, word } = useRotatingWord(words, isOnScreen && !still);

    return (
        <span
            className={cn(
                SITE_SERIF,
                SITE_GRADIENT_TEXT,
                'inline-block text-[30px] leading-none font-normal transition-[opacity,transform] duration-350 motion-reduce:transition-none',
                isLeaving && 'translate-y-1.5 opacity-0',
            )}
            ref={ref}
        >
            {word}
        </span>
    );
}
