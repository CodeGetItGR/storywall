import { Pencil } from 'lucide-react';

import { Loop } from '@/components/site/shared/motion/Loop';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { WISH_MOVES, WISH_PEN } from '@/lib/site/home/wishScene';
import { cn } from '@/lib/utils';

export type Wish = { initials: string; name: string; lines: string[] };

// Each guest's colours: dark, light, and the card's tint.
const COLOURS = [
    { dark: '#0fa3a3', light: '#4fdcc6', tint: '#dff7f3' },
    { dark: '#f2743a', light: '#ffc53a', tint: '#fff2d6' },
] as const;

// The card a guest is writing on, letter by letter, before it flies to the book. Its sizes are shares of the scene.
export function WishWriting({ index, wish, writing }: { index: number; wish: Wish; writing: string }) {
    const { dark, light, tint } = COLOURS[index];
    const move = WISH_MOVES[index];

    return (
        <span className="absolute top-[71.665%] left-[19.692%] z-3 block h-[8.97%] w-[32.8%]">
            <Loop
                as="span"
                className="relative block size-full rounded-[1.9cqw] border-[.3cqw] border-transparent text-left leading-none text-[#1c1917]"
                move={move.card}
                style={{
                    background: `linear-gradient(180deg,#fff 15%,${tint}) padding-box,linear-gradient(105deg,${dark},${light}) border-box`,
                    boxShadow: `0 .7cqw 1.3cqw -.5cqw ${dark},0 2.2cqw 3.6cqw -.9cqw rgba(110,40,30,.55)`,
                }}
            >
                {/* Who */}
                <span
                    className="absolute top-[9%] left-[3.8%] grid aspect-square w-[12.5%] place-items-center rounded-full text-[1.15cqw] font-bold text-white"
                    style={{ background: `linear-gradient(135deg,${dark},${light})` }}
                >
                    {wish.initials}
                </span>
                <b className="absolute top-[13%] left-[18.5%] text-[1.48cqw] whitespace-nowrap">{wish.name}</b>
                <span className="absolute top-[32%] left-[18.5%] text-[1.12cqw] font-semibold whitespace-nowrap" style={{ color: dark }}>
                    {writing}
                </span>
                {/* What */}
                {wish.lines.map((line, row) => (
                    <TypedLine colour={dark} key={line} line={line} move={move.lines[row]} top={row === 0 ? '53%' : '73%'} />
                ))}
                {/* Pen */}
                <span
                    className="absolute -top-[15%] -right-[2.2%] grid aspect-square w-[15%] place-items-center rounded-full shadow-[0_.4cqw_.9cqw_-.2cqw_rgba(190,60,50,.7)]"
                    style={{ background: `linear-gradient(135deg,${dark},${light})` }}
                >
                    <Loop as="span" className="block size-[56%]" move={WISH_PEN} style={{ transformOrigin: '20% 85%' }}>
                        <Pencil className="size-full text-white" strokeWidth={2} />
                    </Loop>
                </span>
            </Loop>
        </span>
    );
}

type TypedLineProps = { colour: string; line: string; move: (typeof WISH_MOVES)[number]['lines'][number]; top: string };

function TypedLine({ colour, line, move, top }: TypedLineProps) {
    return (
        <span className="absolute left-[4.2%] block text-[1.46cqw] leading-[1.3] font-medium whitespace-nowrap" style={{ top }}>
            <span className="block overflow-hidden">
                <Loop as="span" className="block overflow-hidden" move={move.window}>
                    <Loop as="span" className="block" move={move.letters}>
                        {line}
                    </Loop>
                </Loop>
            </span>
            {/* Cursor */}
            <Loop as="span" className="absolute inset-0 block border-l-[.16cqw]" move={move.cursor} style={{ borderColor: colour }} />
        </span>
    );
}

// The same wish once it is in the phone's list. Its sizes are shares of the phone.
export function WishListed({ index, now, wish }: { index: number; now: string; wish: Wish }) {
    return (
        <Loop
            as="span"
            className="absolute left-[3.85%] block h-[58%] w-[92.3%] rounded-[5cqw] bg-[#fdf5ec] px-[3.7cqw] pt-[3.9cqw] text-left text-[#1c1917]"
            move={WISH_MOVES[index].listed}
            style={{ top: index === 0 ? '-61.4%' : '-124.5%' }}
        >
            <b className="block text-[3.65cqw] leading-[1.3] font-semibold">{wish.name}</b>
            <span className="mt-[.6cqw] block text-[3cqw] leading-[1.4] text-[#b9b2ab]">{now}</span>
            <span className="mt-[2.6cqw] block text-[3.55cqw] leading-[1.7]">{wish.lines.join(' ')}</span>
        </Loop>
    );
}

// And on its page of the book, written from top to bottom, under a light.
export function WishInBook({ index, wish }: { index: number; wish: Wish }) {
    const move = WISH_MOVES[index];

    return (
        <span className="absolute left-[66.548%] block h-[10.488%] w-[22.479%]" style={{ top: index === 0 ? '38.454%' : '50.782%' }}>
            {/* Light */}
            <Loop
                as="span"
                className="absolute -top-[8%] right-[2%] -bottom-[6%] -left-[6%] block bg-[radial-gradient(closest-side,rgba(255,178,90,.62),rgba(255,196,110,0))]"
                move={move.glow}
            />
            {/* Wish */}
            <Loop as="span" className="absolute inset-0 block overflow-hidden" move={move.paper}>
                <Loop
                    as="span"
                    className={cn(
                        SITE_SERIF,
                        'block size-full [mask-image:linear-gradient(90deg,#000_55%,transparent_96%)] text-left text-[#3a3128]',
                    )}
                    move={move.ink}
                >
                    <span className="flex items-center gap-[1cqw] pt-[1.1cqw] pl-[1cqw]">
                        <span className="grid size-[3.4cqw] place-items-center rounded-full bg-[#f7efe3] text-[1.05cqw] text-[#c39a55]">
                            {wish.initials}
                        </span>
                        <span className="text-[1.15cqw] leading-none whitespace-nowrap">{wish.name}</span>
                    </span>
                    <span className="relative mt-[1.1cqw] block w-[18.5cqw] pl-[3.7cqw] text-[1.16cqw] leading-[1.48] italic">
                        <span className="absolute top-[-.1cqw] left-[1.1cqw] text-[2.6cqw] leading-none text-[#dcb979] not-italic">“</span>
                        {wish.lines.join(' ')}
                    </span>
                </Loop>
            </Loop>
        </span>
    );
}
