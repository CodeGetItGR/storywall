'use client';

import type { ReactNode } from 'react';

import { useSiteSelection } from '@/hooks/useSiteSelection';
import type { SingleProduct } from '@/lib/site/combinations';
import { cn } from '@/lib/utils';

const SIGN = 'z-1 grid size-8.5 place-items-center justify-self-center rounded-full leading-none text-white shadow-[0_0_0_5px_#fff]';

// The products the picked event type sells, with a plus between them, and an equals sign over "all four together".
export function JourneyProducts({ items }: { items: { card: ReactNode; product: SingleProduct }[] }) {
    const { isOffered } = useSiteSelection();

    return (
        <>
            {/* Products */}
            <ul className="flex flex-col text-left min-[901px]:flex-row min-[901px]:items-stretch">
                {items
                    .filter(({ product }) => isOffered(product))
                    .map(({ card, product }, index) => (
                        <li className="contents" key={product}>
                            {index > 0 && (
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        SIGN,
                                        'mx-auto shrink-0 bg-[linear-gradient(135deg,#f26c6e,#ffb347)] text-[24px] max-[900px]:-my-2.5 min-[901px]:-mx-2.5 min-[901px]:self-center',
                                    )}
                                >
                                    +
                                </span>
                            )}
                            {card}
                        </li>
                    ))}
            </ul>
            {/* All of them */}
            {isOffered('ALL') && (
                <span
                    aria-hidden="true"
                    className={cn(
                        SIGN,
                        'relative z-2 mx-auto mt-2.5 -mb-4.25 bg-[linear-gradient(135deg,#14b8a6,#5eead4)] text-[24px] min-[901px]:mt-3.5',
                    )}
                >
                    =
                </span>
            )}
        </>
    );
}
