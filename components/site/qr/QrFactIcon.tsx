import type { ReactNode } from 'react';

import { Loop } from '@/components/site/shared/motion/Loop';
import { ICON_MOVES } from '@/lib/site/motion/qr';
import type { SiteMove } from '@/lib/site/motion/types';
import { cn } from '@/lib/utils';

export type QrFactIconName = 'lock' | 'star' | 'download' | 'print' | 'file' | 'styles' | 'code';

type Icon = { colors: string; still?: ReactNode; moving: ReactNode; origin?: string; move: SiteMove };

const VIOLET = '[--k:#7455d9] [--k2:#b09af5]';
const ORANGE = '[--k:#f08030] [--k2:#ffc163]';
const GREEN = '[--k:#1fa58c] [--k2:#7bdcb9]';
const PINK = '[--k:#e8557f] [--k2:#ff9f94]';

const ICONS: Record<QrFactIconName, Icon> = {
    lock: {
        colors: VIOLET,
        move: ICON_MOVES.lock,
        moving: <path d="M10.5 14V10a5.5 5.5 0 0 1 11 0v4" />,
        still: (
            <>
                <rect height="14" rx="4" width="20" x="6" y="14" />
                <path d="M16 19.5v3" />
            </>
        ),
    },
    star: {
        colors: ORANGE,
        move: ICON_MOVES.star,
        origin: 'origin-[79.7%_21.9%]',
        moving: <path d="M25.5 2.5l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2L21 7l3.2-1.3z" fill="#fff" />,
        still: (
            <>
                <rect height="19" rx="5" width="21" x="4" y="8" />
                <path d="M5 23l6-5.5 4.5 4 3.5-3 5.5 5" />
            </>
        ),
    },
    download: {
        colors: GREEN,
        move: ICON_MOVES.down,
        moving: <path d="M16 4.5v15M10 14l6 6 6-6" />,
        still: <path d="M5.5 20v3.5a4 4 0 0 0 4 4h13a4 4 0 0 0 4-4V20" />,
    },
    print: {
        colors: GREEN,
        move: ICON_MOVES.paper,
        moving: <path d="M9.5 19h13v8.5h-13z" fill="var(--k)" />,
        still: (
            <>
                <path d="M9 12V4.5h14V12" />
                <rect height="11" rx="3" width="24" x="4" y="12" />
            </>
        ),
    },
    file: {
        colors: PINK,
        move: ICON_MOVES.down,
        moving: <path d="M16.5 14v8M13 19l3.5 3.5L20 19" />,
        still: (
            <>
                <path d="M8 4h11l6 6v18H8z" />
                <path d="M19 4v6h6" />
            </>
        ),
    },
    styles: {
        colors: ORANGE,
        move: ICON_MOVES.card,
        origin: 'origin-[64%_50%]',
        moving: (
            <>
                <rect
                    fill="var(--k)"
                    height="18"
                    rx="3"
                    transform="translate(20.5 16) rotate(8 20 16) translate(-20.5 -16)"
                    width="13"
                    x="14"
                    y="7"
                />
                <path d="M20.5 13.5v5M18 16h5" />
            </>
        ),
        still: <rect height="18" rx="3" transform="translate(10.5 17) rotate(-8 10 17) translate(-10.5 -17)" width="13" x="4" y="8" />,
    },
    code: {
        colors: VIOLET,
        move: ICON_MOVES.tick,
        moving: <path d="M18.5 23l3 3 6-6.5" />,
        still: (
            <>
                <rect height="8.5" rx="2" width="8.5" x="5" y="5" />
                <rect height="8.5" rx="2" width="8.5" x="18.5" y="5" />
                <rect height="8.5" rx="2" width="8.5" x="5" y="18.5" />
            </>
        ),
    },
};

const DRAWING = 'block size-full overflow-visible fill-none stroke-white stroke-[2.2] [stroke-linecap:round] [stroke-linejoin:round]';

// A white drawing on a coloured tile, with one part that moves.
export function QrFactIcon({ className, name }: { className: string; name: QrFactIconName }) {
    const { colors, still, moving, origin, move } = ICONS[name];

    return (
        <span
            aria-hidden="true"
            className={cn(
                'grid flex-none place-items-center bg-[linear-gradient(140deg,var(--k2),var(--k))] shadow-[0_14px_22px_-12px_var(--k),inset_0_1px_0_rgba(255,255,255,.45)] transition-transform duration-400 ease-[cubic-bezier(.34,1.56,.64,1)] group-hover:scale-110 group-hover:-rotate-7 motion-reduce:transition-none',
                colors,
                className,
            )}
        >
            <span className="relative block size-(--icon,35px)">
                <svg className={DRAWING} viewBox="0 0 32 32">
                    {still}
                </svg>
                <Loop as="span" className={cn('absolute inset-0 block', origin)} move={move}>
                    <svg className={DRAWING} viewBox="0 0 32 32">
                        {moving}
                    </svg>
                </Loop>
            </span>
        </span>
    );
}
