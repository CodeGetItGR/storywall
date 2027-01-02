import type { ComponentProps, ReactNode } from 'react';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { cn } from '@/lib/utils';

type HomeCardProps = ComponentProps<'section'> & {
    // The picture's scene, with its size and place.
    art: ReactNode;
    // Over the card's whole width, under both columns.
    below?: ReactNode;
    // The words on the right, the picture on the left.
    reversed?: boolean;
};

// The large coloured card of one product. On a phone the picture stands between the heading and the text: each part of
// `children` says with HOME_CARD_AFTER whether it comes after it.
export function HomeCard({ art, below, children, className, reversed = false, ...props }: HomeCardProps) {
    return (
        <section
            className={cn(
                'relative mx-3 mt-4.5 flex flex-col overflow-hidden rounded-[26px] px-5 pt-6.5 pb-5.5 min-[901px]:mx-auto min-[901px]:grid min-[901px]:w-[min(var(--site-w),100%-32px)] min-[901px]:gap-x-5 min-[901px]:rounded-[34px] min-[901px]:px-14.5 min-[901px]:pt-14 min-[901px]:pb-7.5',
                reversed ? 'min-[901px]:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)]' : 'min-[901px]:grid-cols-[minmax(0,1.12fr)_minmax(0,.88fr)]',
                className,
            )}
            {...props}
        >
            {/* Words */}
            <div
                className={cn(
                    'contents min-[901px]:relative min-[901px]:z-1 min-[901px]:block min-[901px]:self-center',
                    reversed && 'min-[901px]:col-start-2 min-[901px]:text-right',
                )}
            >
                {children}
            </div>
            {/* Picture */}
            {art}
            {below}
        </section>
    );
}

const HOME_CARD_AFTER = 'max-[900px]:order-1';

export function HomeCardEyebrow({ children }: { children: ReactNode }) {
    return <p className="text-[12px] tracking-[.02em] uppercase">{children}</p>;
}

type HomeCardNameProps = { children: ReactNode; className?: string; icon: ReactNode };

export function HomeCardName({ children, className, icon }: HomeCardNameProps) {
    return (
        <h2
            className={cn(
                SITE_SERIF,
                'mt-3 mb-1 inline-flex w-fit max-w-full items-center gap-2 rounded-full bg-white py-1.5 pr-4 pl-1.5 text-left text-[19px] leading-[1.2] font-normal shadow-[0_14px_28px_-12px_rgba(0,0,0,.25)] min-[901px]:mt-3.5 min-[901px]:mb-0 min-[901px]:gap-2.5 min-[901px]:py-2 min-[901px]:pr-5.5 min-[901px]:pl-2 min-[901px]:text-[24px]',
                className,
            )}
        >
            <span
                aria-hidden="true"
                className="-my-[1.5px] min-[901px]:-my-[1.4px] min-[901px]:[&_svg]:size-4.5 [&>span]:size-7.5 min-[901px]:[&>span]:size-8.5"
            >
                {icon}
            </span>
            <span>{children}</span>
        </h2>
    );
}

export function HomeCardBig({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <p
            className={cn(
                SITE_SERIF,
                'mt-3.5 text-[30px] leading-[1.1] font-bold min-[901px]:mt-4 min-[901px]:mb-5.5 min-[901px]:text-[clamp(30px,3.2vw,38px)] min-[901px]:leading-[1.08]',
                className,
            )}
        >
            {children}
        </p>
    );
}

// The gradient of the pages, the other way round: from gold to coral, as wide as the words.
export function HomeCardGold({ children }: { children: ReactNode }) {
    return <span className="block bg-[linear-gradient(90deg,#ffa94a,#f26c6e)] bg-clip-text text-transparent min-[901px]:inline">{children}</span>;
}

export function HomeCardCopy({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <p
            className={cn(
                HOME_CARD_AFTER,
                'mt-4 text-[15.5px] leading-normal min-[901px]:mt-0 min-[901px]:mb-7 min-[901px]:text-[14.5px] min-[901px]:leading-[1.7]',
                className,
            )}
        >
            {children}
        </p>
    );
}

export function HomeCardButtons({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <div
            className={cn(
                HOME_CARD_AFTER,
                'mt-5.5 flex flex-col gap-2.5 min-[901px]:mt-0 min-[901px]:flex-row min-[901px]:flex-wrap min-[901px]:items-center',
                className,
            )}
        >
            {children}
        </div>
    );
}

export { HOME_CARD_AFTER };
