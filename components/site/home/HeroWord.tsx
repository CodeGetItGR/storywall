'use client';

import { useRef } from 'react';

import { SITE_GRADIENT_TEXT, SITE_SERIF } from '@/components/site/shared/siteStyles';
import { useSiteWord } from '@/hooks/useSiteWord';
import { cn } from '@/lib/utils';

// The event the line above the heading names, one after the other. Screen readers get all of them at once.
export function HeroWord({ words }: { words: readonly string[] }) {
    const ref = useRef<HTMLSpanElement>(null);
    const { word, isLeaving } = useSiteWord(ref, words);

    return (
        <span ref={ref}>
            <span className="sr-only">{words.join(', ')}</span>
            <span
                aria-hidden="true"
                className={cn(
                    SITE_GRADIENT_TEXT,
                    SITE_SERIF,
                    'inline-block min-w-[4ch] text-[27px] leading-[1.55] font-normal transition-[opacity,transform] duration-350 motion-reduce:transition-none',
                    isLeaving && 'translate-y-1.5 opacity-0',
                )}
            >
                {word}
            </span>
        </span>
    );
}
