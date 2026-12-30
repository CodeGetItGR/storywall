import { useTranslations } from 'next-intl';

import { FacebookIcon, InstagramIcon, MessengerIcon, ViberIcon, WhatsAppIcon } from '@/components/site/socialFeed/FeedIcons';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop, FeedScene } from '@/components/site/socialFeed/FeedMotion';
import { handFont } from '@/components/site/socialFeed/handFont';
import { WithoutBadge } from '@/components/site/socialFeed/WithBadge';
import { cn } from '@/lib/utils';

type MessageTexts = { name: string; app: string; text: string };

// `--r`: how far a print leans. `--dx`: where it drifts.
const PRINTS = [
    { name: 'first-dance', className: 'top-[3cqw] left-[5cqw] [--dx:-1.5cqw] [--r:-8deg] min-[901px]:top-[12.5cqw] min-[901px]:left-[4cqw]' },
    { name: 'newlyweds-arrive', className: 'top-[5cqw] left-[51cqw] [--dx:0cqw] [--r:3deg] min-[901px]:top-[3.5cqw] min-[901px]:left-[34.5cqw]' },
    {
        name: 'table-kiss',
        className: 'top-[63cqw] left-[28cqw] [--dx:1.5cqw] [--r:-4deg] min-[901px]:top-[12.5cqw] min-[901px]:left-[65cqw] min-[901px]:[--r:7deg]',
    },
] as const;

// `start`: when the message arrives, in percent of the turn.
const MESSAGES = [
    {
        Icon: ViberIcon,
        color: '#7360f2',
        unread: 12,
        start: 5.71,
        className: 'top-[41cqw] left-[7cqw] -rotate-3 min-[901px]:top-[21cqw] min-[901px]:left-[29cqw]',
    },
    { Icon: MessengerIcon, color: '#0866ff', unread: 5, start: 16.43, className: 'top-[3cqw] right-[1cqw] rotate-4' },
    {
        Icon: InstagramIcon,
        color: '#e4305f',
        unread: 9,
        start: 25.71,
        className: 'top-[92cqw] left-0 rotate-[2.5deg] min-[901px]:top-[43cqw] min-[901px]:left-[1cqw]',
    },
    {
        Icon: WhatsAppIcon,
        color: '#1fb457',
        unread: 31,
        start: 33.57,
        className: 'top-[59cqw] right-[1cqw] -rotate-[2.5deg] min-[901px]:top-[32cqw] min-[901px]:right-0',
    },
    {
        Icon: FacebookIcon,
        color: '#0866ff',
        unread: 3,
        start: 40,
        className: 'top-[22cqw] left-[1cqw] -rotate-5 min-[901px]:top-[6cqw] min-[901px]:left-[2cqw]',
    },
    {
        Icon: ViberIcon,
        color: '#7360f2',
        unread: 27,
        start: 45,
        className: 'top-[76cqw] right-[3cqw] rotate-[3.5deg] min-[901px]:top-[49cqw] min-[901px]:right-[6cqw]',
    },
];

// The wedding's photos fade while everyone asks for them in a different app.
export function QrWithout() {
    const t = useTranslations('SiteSocialFeed.qr.without');
    const captions = t.raw('captions') as string[];
    const messages = t.raw('messages') as MessageTexts[];

    return (
        <div className="mx-3 my-0 grid grid-cols-1 items-center gap-2 rounded-[30px] bg-[#f2f1ef] px-5 pt-4.5 pb-4 min-[901px]:m-0 min-[901px]:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] min-[901px]:gap-6.5 min-[901px]:rounded-[40px] min-[901px]:pt-6.5 min-[901px]:pr-10 min-[901px]:pb-3.5 min-[901px]:pl-5.5">
            {/* Lost photos */}
            <FeedScene
                aria-label={t('pictureLabel')}
                className="@container relative -mx-2 mt-0 mb-2.5 aspect-[100/121] min-[901px]:m-0 min-[901px]:aspect-[100/62]"
                phoneRate={1.5}
                rate={1.25}
                role="img"
            >
                {PRINTS.map(({ name, className }, index) => (
                    <FeedLoop
                        className={cn(
                            'absolute h-[54cqw] w-[44cqw] rounded-[1.5cqw] bg-white px-[2cqw] pt-[2cqw] pb-[7.5cqw] shadow-[0_16px_26px_-14px_rgba(40,30,25,.55),0_0_0_1px_rgba(60,45,35,.06)] min-[901px]:h-[39cqw] min-[901px]:w-[31cqw] min-[901px]:rounded-[1cqw] min-[901px]:px-[1.5cqw] min-[901px]:pt-[1.5cqw] min-[901px]:pb-[5.5cqw]',
                            className,
                        )}
                        key={name}
                        play={['lostPhoto', index * 0.5]}
                    >
                        <FeedImage
                            alt={captions[index]}
                            className="block size-full max-w-full rounded-[.5cqw] object-cover filter-[grayscale(.75)_sepia(.12)_brightness(1.04)]"
                            name={name}
                            sizes="(min-width: 901px) 160px, 44vw"
                        />
                        <span
                            className={cn(
                                'absolute right-0 bottom-0 left-0 flex h-[8.5cqw] items-center justify-center leading-none font-normal whitespace-nowrap text-[#3d3a52] min-[901px]:h-[6.2cqw]',
                                handFont.className,
                                index === 0 ? 'text-[4cqw] min-[901px]:text-[2.85cqw]' : 'text-[4.8cqw] min-[901px]:text-[3.5cqw]',
                            )}
                        >
                            {captions[index]}
                        </span>
                    </FeedLoop>
                ))}
                {/* Messages */}
                <FeedLoop className="absolute inset-0" play="LOST_SHAKE">
                    {messages.map(({ name, app, text }, index) => {
                        const { Icon, color, unread, start, className } = MESSAGES[index];
                        return (
                            <FeedLoop
                                className={cn(
                                    'absolute flex w-max max-w-[96cqw] origin-[20%_0] items-center gap-2.75 rounded-[18px] bg-[rgba(255,255,255,.97)] py-2.25 pr-4 pl-2.75 shadow-[0_14px_28px_-14px_rgba(40,30,25,.55),0_0_0_1px_rgba(60,45,35,.05)]',
                                    className,
                                )}
                                key={name}
                                play={['message', start]}
                            >
                                <span className="relative grid size-9 flex-none place-items-center rounded-[11px] bg-[#f4f3f2]">
                                    <Icon className="size-5.5" fill={color} />
                                    <span className="absolute -top-1.75 -right-1.75 min-w-4.5 rounded-[9px] bg-[#f0384d] px-1.25 py-0 text-center text-[11px] leading-[18px] font-bold text-white">
                                        {unread}
                                    </span>
                                </span>
                                <div>
                                    <div className="flex justify-between gap-3">
                                        <b className="block text-[14px] leading-[17px] text-[#1d1d1f]">{name}</b>
                                        <small className="text-[11.5px] leading-[17px] text-[#77706a]">{app}</small>
                                    </div>
                                    <p className="mx-0 mt-0.25 mb-0 text-[min(14px,4.1cqw)] leading-[1.3] whitespace-nowrap text-[#444]">{text}</p>
                                </div>
                            </FeedLoop>
                        );
                    })}
                </FeedLoop>
            </FeedScene>
            {/* What it is like */}
            <div>
                <WithoutBadge className="mb-4">{t('label')}</WithoutBadge>
                <ul>
                    {(t.raw('items') as string[]).map((item) => (
                        <li
                            className="relative border-t border-[#dcd8d3] py-3.25 pr-0 pl-8 text-[17px] leading-[1.3] text-[#5b5550] before:absolute before:top-3.5 before:left-0.5 before:text-[14px] before:font-bold before:text-[#a39b94] before:content-['✕'/''] min-[901px]:text-[17.5px]"
                            key={item}
                        >
                            {item}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
