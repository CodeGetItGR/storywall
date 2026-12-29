import Image from 'next/image';
import type { CSSProperties } from 'react';

import { cn } from '@/lib/utils';

interface LogoProps {
    direction?: 'row' | 'col';
    iconClassName?: string;
    wordmarkClassName?: string;
    /** 'gradient' paints the wordmark with the icon's brand gradient, 'text' with the colour of the text around it, instead of its flat fill. */
    wordmarkVariant?: 'default' | 'gradient' | 'text';
    className?: string;
}

export function Logo({
    direction = 'row',
    iconClassName = 'h-8 w-auto sm:h-9 lg:h-10',
    wordmarkClassName = 'h-6 w-auto sm:h-5 md:h-6 lg:h-9',
    wordmarkVariant = 'default',
    className,
}: LogoProps) {
    return (
        <div className={cn('flex items-center gap-3', direction === 'col' ? 'flex-col' : 'flex-row', className)}>
            <Image src="/assets/Logo.svg" loading="eager" alt="StoryWall" width={30} height={32} className={iconClassName} unoptimized />
            {wordmarkVariant !== 'default' ? (
                <MaskedWordmark className={wordmarkClassName} paint={WORDMARK_PAINT[wordmarkVariant]} />
            ) : (
                <Image src="/assets/LogoText.svg" loading="eager" alt="StoryWall" width={117} height={28} className={wordmarkClassName} unoptimized />
            )}
        </div>
    );
}

const WORDMARK_PAINT = {
    gradient: { backgroundImage: 'linear-gradient(132deg, #C777B1 20%, #E48279 43%, #F2885C 54%, #FEC463 99%)' },
    text: { backgroundColor: 'currentColor' },
} satisfies Record<string, CSSProperties>;

// The wordmark's shape, cut out of a paint.
function MaskedWordmark({ className, paint }: { className?: string; paint: CSSProperties }) {
    return (
        <span
            role="img"
            aria-label="StoryWall"
            className={cn('inline-block aspect-117/28', className)}
            style={{
                ...paint,
                WebkitMaskImage: 'url(/assets/LogoText.svg)',
                maskImage: 'url(/assets/LogoText.svg)',
                WebkitMaskRepeat: 'no-repeat',
                maskRepeat: 'no-repeat',
                WebkitMaskSize: 'contain',
                maskSize: 'contain',
                WebkitMaskPosition: 'center',
                maskPosition: 'center',
            }}
        />
    );
}
