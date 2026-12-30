import { type ReactNode, useId } from 'react';

import { SceneArt } from '@/components/site/home/SceneArt';
import { ScrollRow } from '@/components/site/shared/ScrollRow';
import type { HomeArtName } from '@/lib/site/home/art';
import { cn } from '@/lib/utils';

type HomeIncludedProps = {
    heading: string;
    items: readonly { art: HomeArtName; text: ReactNode }[];
    // The QR card's: five larger pictures in their own colours. The other card's are line drawings.
    size: 'large' | 'small';
};

// What else comes with a product, along the bottom of its card. The row scrolls sideways on a phone.
export function HomeIncluded({ heading, items, size }: HomeIncludedProps) {
    const headingId = useId();
    const isLarge = size === 'large';
    return (
        <div className="mt-8 border-t border-[rgba(60,90,80,.15)] pt-6 max-[900px]:order-1 min-[901px]:col-span-2 min-[901px]:mt-10 min-[901px]:pt-7">
            <p className="mb-5.5 text-center text-[12.5px] leading-[1.3] font-bold tracking-[.02em] text-[#4f6b61] uppercase" id={headingId}>
                {heading}
            </p>
            <ScrollRow
                className={cn(
                    '-mx-5 flex [scrollbar-width:none] gap-3.5 overflow-x-auto px-5 pb-1 text-center min-[901px]:mx-auto min-[901px]:grid min-[901px]:gap-4 min-[901px]:overflow-visible min-[901px]:p-0 [&::-webkit-scrollbar]:hidden',
                    isLarge ? 'min-[901px]:grid-cols-5' : 'min-[901px]:max-w-127.5 min-[901px]:grid-cols-3',
                )}
                labelledBy={headingId}
            >
                {items.map(({ art, text }) => (
                    <li
                        className="flex flex-[0_0_38%] flex-col items-center gap-3 text-[14px] leading-[1.2] font-semibold min-[901px]:text-[14.5px]"
                        key={art}
                    >
                        <SceneArt
                            art={art}
                            className={cn('w-auto', isLarge ? 'h-20 min-[901px]:h-24' : 'h-14 brightness-[.6] saturate-[1.8] min-[901px]:h-16')}
                        />
                        <span className={cn(isLarge && 'font-normal')}>{text}</span>
                    </li>
                ))}
            </ScrollRow>
        </div>
    );
}
