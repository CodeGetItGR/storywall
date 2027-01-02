'use client';

import { motion } from 'framer-motion';
import { Camera, CirclePlus, type LucideIcon } from 'lucide-react';
import { type ReactNode, useRef } from 'react';

import { SongIcon } from '@/components/site/home/SongIcon';
import { Loop } from '@/components/site/shared/motion/Loop';
import { type HeroMenuMode, useHeroMenu } from '@/hooks/useHeroMenu';
import { useSiteMotionStill } from '@/hooks/useSiteMotionStill';
import { HERO_MENU_ITEMS, HERO_MENU_SHADE, HERO_PLUS_PRESS, HERO_PLUS_TURN, HERO_RING } from '@/lib/site/home/heroScene';
import type { SiteMove } from '@/lib/site/motion/types';
import { cn } from '@/lib/utils';

export type HeroMenuCopy = { newPost: string; post: string; story: string; song: string };

const ITEMS: readonly { key: 'post' | 'story' | 'song'; top: string; icon: LucideIcon | typeof SongIcon }[] = [
    { key: 'post', top: '64.47%', icon: Camera },
    { key: 'story', top: '73.28%', icon: CirclePlus },
    { key: 'song', top: '82.09%', icon: SongIcon },
];
const HIDDEN = { opacity: 0, transform: 'translate(0%, 22%) scale(0.92)' };
const SHOWN = { opacity: 1, transform: 'translate(0%, 0%) scale(1)' };

// Moves by itself, or stands where the visitor's tap put it.
function MenuPart({ children, className, mode, move }: { children?: ReactNode; className?: string; mode: HeroMenuMode; move: SiteMove }) {
    const still = useSiteMotionStill();
    if (mode === 'auto') {
        return (
            <Loop as="span" className={className} move={move}>
                {children}
            </Loop>
        );
    }
    const isOpen = mode === 'open';
    return (
        <motion.span
            animate={isOpen ? SHOWN : HIDDEN}
            className={className}
            initial={isOpen ? HIDDEN : SHOWN}
            transition={still ? { duration: 0 } : { duration: 0.28, ease: [0.34, 1.4, 0.64, 1] }}
        >
            {children}
        </motion.span>
    );
}

// The + of the phone's bar and the three things it adds, at twice the size it shows (see SCREEN_TILT). The button names all three, so the rows are decoration.
export function HeroMenu({ copy }: { copy: HeroMenuCopy }) {
    const lastItemRef = useRef<HTMLSpanElement>(null);
    const { mode, handleTap } = useHeroMenu(lastItemRef);

    return (
        <>
            {/* Shade */}
            <span aria-hidden="true" className="pointer-events-none">
                <MenuPart className="absolute inset-0 block bg-black/14" mode={mode} move={HERO_MENU_SHADE} />
            </span>
            {/* Rows */}
            {ITEMS.map(({ key, top, icon: Icon }, index) => (
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[24.6%] block h-[7.55%] w-[50.6%]"
                    key={key}
                    ref={key === 'song' ? lastItemRef : undefined}
                    style={{ top }}
                >
                    <MenuPart
                        className="flex size-full items-center justify-between rounded-[1.65em] border-[.04em] border-[#f7b6d2] bg-white px-[1.2em] text-[max(1.4cqw,2.32cqh)] leading-none font-medium text-[#1c1917] shadow-[0_.5em_1em_-.5em_rgba(60,40,40,.35)]"
                        mode={mode}
                        move={HERO_MENU_ITEMS[index]}
                    >
                        {copy[key]}
                        <Icon className="size-[1.35em]" strokeWidth={2} />
                    </MenuPart>
                </span>
            ))}
            {/* Button */}
            <button
                aria-expanded={mode === 'open'}
                aria-label={copy.newPost}
                className="absolute top-[88%] left-[36%] h-[12%] w-[28%] cursor-pointer rounded-[24%] outline-offset-0 outline-[#141414] [-webkit-tap-highlight-color:transparent] focus-visible:outline-4"
                type="button"
                onClick={handleTap}
            >
                <Loop
                    as="span"
                    className="absolute top-[19.01%] left-[18.254%] block aspect-square w-[63.492%] rounded-full border-[max(.18cqw,.3cqh)] border-white bg-[linear-gradient(135deg,#c86fc9_0%,#f58a5e_45%,#ffcb5c_100%)]"
                    move={HERO_PLUS_PRESS}
                >
                    <MenuTurn mode={mode} />
                </Loop>
            </button>
        </>
    );
}

// The + that turns into an x while the menu is open.
function MenuTurn({ mode }: { mode: HeroMenuMode }) {
    const plus = (
        <svg className="size-full" fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="2.5" viewBox="0 0 24 24">
            <path d="M5 12h14M12 5v14" />
        </svg>
    );
    const className = 'absolute inset-[28%] block transition-transform duration-200 motion-reduce:transition-none';
    return mode === 'auto' ? (
        <Loop as="span" className={className} move={HERO_PLUS_TURN}>
            {plus}
        </Loop>
    ) : (
        <span className={cn(className, mode === 'open' && 'rotate-45')}>{plus}</span>
    );
}

// The ring around the + that asks for a tap.
export function HeroRing() {
    return (
        <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[69.431%] left-[77.331%] block aspect-square w-[3.3%] -translate-1/2 motion-reduce:hidden"
        >
            <Loop as="span" className="block size-full rounded-full border-[.2cqw] border-[#ff7d62]" move={HERO_RING} />
        </span>
    );
}
