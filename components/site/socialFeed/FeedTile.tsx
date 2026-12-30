import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import { FeedTick } from '@/components/site/socialFeed/FeedTick';
import { TILE_DRAWINGS } from '@/components/site/socialFeed/tileDrawings';
import { cn } from '@/lib/utils';

// The three small hearts that rise from the reactions tile.
const TINY_HEARTS = ['', '[--s:.75] [--x:18px]', '[--s:.6] [--x:-3px]'].map((where, index) => (
    <FeedLoop as="span" className={cn('absolute top-0.5 left-6 size-4.25', where)} key={where} play={['tinyHeart', index]}>
        <svg className="size-full" fill="#ee5a5f" viewBox="0 0 24 24">
            <path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z" />
        </svg>
    </FeedLoop>
));

export type FeedTileIcon = keyof typeof TILE_DRAWINGS;

const TONES: Record<FeedTileIcon, string> = {
    posts: '[--k2:#6fd6c4] [--k:#25a596]',
    stories: '[--k2:#ff9a8b] [--k:#ea4f86]',
    reactions: '[--k2:#ffc644] [--k:#f5822f]',
    comments: '[--k2:#b39df5] [--k:#7a5be0]',
    private: '[--k2:#86c3f5] [--k:#3f86d6]',
    repost: '[--k2:#ffbf6b] [--k:#ee7d3a]',
    scan: '[--k2:#ff9f94] [--k:#e8557f]',
    upload: '[--k2:#ffc163] [--k:#f08030]',
    album: '[--k2:#7bdcb9] [--k:#1fa58c]',
    wishbook: '[--k2:#ffc163] [--k:#f08030]',
    coming: '[--k2:#7bdcb9] [--k:#1fa58c]',
    plusOnes: '[--k2:#ffc163] [--k:#f08030]',
    reports: '[--k2:#b09af5] [--k:#7455d9]',
    coHost: '[--k2:#7bdcb9] [--k:#1fa58c]',
    remove: '[--k2:#ff9d8a] [--k:#ec5767]',
    members: '[--k2:#8fc0f5] [--k:#4a86e8]',
    reply: '[--k2:#7bdcb9] [--k:#1fa58c]',
};

// Ticks that draw themselves, as paths on the drawing's 32 by 32 field.
const TICKS: Partial<Record<FeedTileIcon, string>> = { coming: 'M10.5 16.5l4 4 7.5-8', reply: 'M12 13.2l3 3 5.2-5.4' };

type FeedTileProps = { className?: string; icon: FeedTileIcon; iconClassName?: string };

// The coloured square with a white drawing in it. It turns a little when the visitor points at the card around it
// (`group/tile`).
export function FeedTile({ className, icon, iconClassName }: FeedTileProps) {
    const tick = TICKS[icon];

    return (
        <span
            aria-hidden="true"
            className={cn(
                'relative grid size-14.5 flex-none place-items-center rounded-[19px] bg-[linear-gradient(140deg,var(--k2),var(--k))] shadow-[0_14px_22px_-12px_var(--k),inset_0_1px_0_rgba(255,255,255,.45)] transition-transform duration-400 ease-[cubic-bezier(.34,1.56,.64,1)] group-hover/tile:scale-110 group-hover/tile:-rotate-7 motion-reduce:transition-none',
                TONES[icon],
                className,
            )}
        >
            <span className={cn('relative size-9', iconClassName)}>
                <svg
                    className="size-full overflow-visible"
                    fill="none"
                    stroke="#fff"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.2"
                    viewBox="0 0 32 32"
                >
                    {TILE_DRAWINGS[icon]}
                </svg>
                {tick && <FeedTick d={tick} duration={3.4} stroke="#fff" strokeWidth="2.2" />}
            </span>
            {icon === 'reactions' && TINY_HEARTS}
        </span>
    );
}
