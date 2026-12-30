'use client';

import { useRef } from 'react';

import { SITE_GRADIENT_TEXT, SITE_SERIF } from '@/components/site/shared/siteStyles';
import { useSiteWord } from '@/hooks/useSiteWord';
import { cn } from '@/lib/utils';

export function HeroWord({ words }: { words: readonly string[] }) {
    const ref = useRef<HTMLSpanElement>(null);
    const { isLeaving, word } = useSiteWord(ref, words);

    return (
        <span
            className={cn(
                SITE_SERIF,
                SITE_GRADIENT_TEXT,
                'inline-block text-[30px] leading-none font-normal transition-[opacity,translate] duration-350 motion-reduce:transition-none',
                isLeaving && 'translate-y-1.5 opacity-0',
            )}
            ref={ref}
        >
            {word}
        </span>
    );
}
