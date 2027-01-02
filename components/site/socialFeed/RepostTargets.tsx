import { FacebookIcon, HeartIcon, InstagramIcon, TikTokIcon } from '@/components/site/socialFeed/FeedIcons';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import type { RepostTexts } from '@/components/site/socialFeed/RepostCard';
import { cn } from '@/lib/utils';

// `--x` and `--y`: where its photo flies from. `delay`: seconds after the first one.
const NETWORKS = [
    {
        name: 'Facebook',
        Icon: FacebookIcon,
        photo: 'church-guests',
        delay: 0,
        className:
            'top-[140cqw] left-0 bg-[linear-gradient(150deg,#cfe2ff,#edf4ff)] [--x:34.5cqw] [--y:-101cqw] min-[901px]:top-[15cqw] min-[901px]:left-[44cqw] min-[901px]:[--x:-36cqw] min-[901px]:[--y:-.2cqw]',
        logo: '#0866ff',
        nameClassName: 'text-[#1558bd]',
    },
    {
        name: 'Instagram',
        Icon: InstagramIcon,
        photo: 'groom-friends',
        delay: 2.4,
        className:
            'top-[128cqw] left-[34.5cqw] bg-[linear-gradient(35deg,#ffe3b3,#ffd0de_50%,#e6d3ff)] [--x:0cqw] [--y:-89cqw] min-[901px]:top-[9cqw] min-[901px]:left-[63.5cqw] min-[901px]:[--x:-55.5cqw] min-[901px]:[--y:5.8cqw]',
        logo: '#e4305f',
        nameClassName: 'text-[#a81f68]',
    },
    {
        name: 'TikTok',
        Icon: TikTokIcon,
        photo: 'party',
        delay: 4.8,
        className:
            'top-[140cqw] left-[69cqw] bg-[linear-gradient(115deg,#bff3f1,#f7fbfb_50%,#ffcbd5)] [--x:-34.5cqw] [--y:-101cqw] min-[901px]:top-[15cqw] min-[901px]:left-[83cqw] min-[901px]:[--x:-75cqw] min-[901px]:[--y:-.2cqw]',
        logo: '#000',
        nameClassName: 'text-[#111]',
    },
] as const;

// The hearts that fly up from each repost.
const HEARTS = [
    { after: 0, className: '[--s:1.1] [--w:1.5]' },
    { after: 0.28, className: '[--s:.75] [--w:5]' },
    { after: 0.6, className: '[--s:1.3] [--w:3]' },
    { after: 0.95, className: '[--s:.85] [--w:7]' },
    { after: 1.3, className: '[--s:1] [--w:.5]' },
];

// Facebook, Instagram and TikTok: each gets its photo, then the hearts.
export function RepostTargets({ posts }: { posts: RepostTexts[] }) {
    return NETWORKS.map(({ name, Icon, photo, delay, className, logo, nameClassName }, index) => (
        <div
            className={cn(
                'absolute z-1 w-[31cqw] rounded-[4.4cqw] p-[1.8cqw] shadow-[inset_0_0_0_1px_rgba(255,255,255,.9),0_18px_36px_-18px_rgba(105,80,140,.5)] min-[901px]:w-[17cqw] min-[901px]:rounded-[2.6cqw] min-[901px]:p-[1.2cqw]',
                className,
            )}
            key={name}
        >
            {/* Network */}
            <div className="flex h-[8.5cqw] items-center gap-[1.5cqw] pb-[1.4cqw] min-[901px]:h-[5cqw] min-[901px]:gap-[1cqw] min-[901px]:pb-[.8cqw]">
                <Icon className="size-[6cqw] flex-none min-[901px]:size-[3.4cqw]" fill={logo} />
                <b className={cn('text-[4.1cqw] leading-none min-[901px]:text-[2.2cqw]', nameClassName)}>{name}</b>
            </div>
            {/* Photo */}
            <div className="relative h-[27.4cqw] rounded-[3cqw] bg-[rgba(255,255,255,.6)] min-[901px]:h-[14.6cqw] min-[901px]:rounded-[1.8cqw]">
                <FeedLoop className="size-full" play={['repost', 'flight', delay]}>
                    <FeedImage
                        alt={posts[index].alt}
                        className="block size-full max-w-full rounded-[3cqw] object-cover min-[901px]:rounded-[1.8cqw]"
                        name={photo}
                        sizes="(min-width: 901px) 160px, 30vw"
                    />
                </FeedLoop>
            </div>
            {/* Likes */}
            <div
                aria-hidden="true"
                className="relative z-2 flex h-[7.4cqw] items-center gap-[2cqw] pt-[1.4cqw] [--k:1.75cqw] min-[901px]:h-[5cqw] min-[901px]:gap-[1.2cqw] min-[901px]:pt-[.8cqw] min-[901px]:[--k:1cqw]"
            >
                <FeedLoop as="span" play={['repost', 'like', delay]}>
                    <HeartIcon className="size-[5.4cqw] min-[901px]:size-[3.2cqw]" fill="#f0506e" />
                </FeedLoop>
                <span className="h-[1.6cqw] w-[12cqw] rounded-[1cqw] bg-[rgba(255,255,255,.85)] min-[901px]:h-[1cqw] min-[901px]:w-[7cqw]" />
                {HEARTS.map(({ after, className: heartClassName }) => (
                    <FeedLoop
                        as="span"
                        className={cn(
                            'absolute top-[1.75cqw] left-[.35cqw] size-[5.6cqw] min-[901px]:top-[1cqw] min-[901px]:left-[.2cqw] min-[901px]:size-[3.2cqw]',
                            heartClassName,
                        )}
                        key={after}
                        play={['repost', 'hearts', delay + after]}
                    >
                        <HeartIcon className="size-full drop-shadow-[0_1px_2px_rgba(120,0,40,.25)]" fill="#f0506e" />
                    </FeedLoop>
                ))}
            </div>
        </div>
    ));
}
