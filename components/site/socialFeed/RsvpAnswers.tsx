import { useTranslations } from 'next-intl';

import { type Channel, ChannelLogo } from '@/components/site/socialFeed/ChannelLogo';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import { ANSWER_TIMES } from '@/lib/site/motion/socialFeed/rsvp';
import type { FeedFaceName } from '@/lib/site/socialFeed/pictures';
import { cn } from '@/lib/utils';

type Answer = {
    guest: keyof typeof ANSWER_TIMES;
    channel: Channel;
    // Its place, and with `--x` and `--y` the way from there to its row in the list.
    className: string;
    face: FeedFaceName;
    isNo?: boolean;
    tilt: string;
};

const ANSWERS: Answer[] = [
    {
        guest: 'katerina',
        channel: 'Viber',
        face: 'face-katerina',
        tilt: 'top-[37.9%] -rotate-9',
        className:
            'top-[29.5cqw] left-[5cqw] aspect-[545/269] [--x:25.28cqw] [--y:127.6cqw] min-[901px]:top-[12.5cqw] min-[901px]:left-[3.5cqw] min-[901px]:[--x:57.56cqw] min-[901px]:[--y:10.6cqw]',
    },
    {
        guest: 'petros',
        channel: 'WhatsApp',
        face: 'face-petros',
        isNo: true,
        tilt: 'top-[32.7%] rotate-[15.5deg]',
        className:
            'top-[42cqw] left-[38cqw] aspect-[518/284] [--x:5.5cqw] [--y:128.5cqw] min-[901px]:top-[19.5cqw] min-[901px]:left-[8cqw] min-[901px]:[--x:61.3cqw] min-[901px]:[--y:12.3cqw]',
    },
    {
        guest: 'maria',
        channel: 'Messenger',
        face: 'face-maria-kosti',
        tilt: 'top-[32.5%] rotate-[3.5deg]',
        className:
            'top-[58.5cqw] left-[5cqw] aspect-[491/237] [--x:25.28cqw] [--y:106.2cqw] min-[901px]:top-[27.2cqw] min-[901px]:left-[3cqw] min-[901px]:[--x:58.06cqw] min-[901px]:[--y:.6cqw]',
    },
    {
        guest: 'theodora',
        channel: 'Email',
        face: 'face-theodora',
        tilt: 'top-[37.8%] -rotate-[11.5deg]',
        className:
            'top-[72cqw] left-[36cqw] aspect-[599/288] [--x:-5.72cqw] [--y:98.8cqw] min-[901px]:top-[33cqw] min-[901px]:left-[8.5cqw] min-[901px]:[--x:52.56cqw] min-[901px]:[--y:-1.4cqw]',
    },
    {
        guest: 'giorgos',
        channel: 'SMS',
        face: 'face-giorgos',
        tilt: 'top-[32%] rotate-5',
        className:
            'top-[88.5cqw] left-[7cqw] aspect-[481/231] [--x:23.28cqw] [--y:87.2cqw] min-[901px]:top-[39.5cqw] min-[901px]:left-[4cqw] min-[901px]:[--x:57.06cqw] min-[901px]:[--y:-4.9cqw]',
    },
];

function AnswerCard({ answer: { guest, channel, face, isNo, tilt } }: { answer: Answer }) {
    const t = useTranslations(`SiteSocialFeed.rsvp.answers.${guest}`);

    return (
        <div className={cn('@container absolute left-[43%] w-[86.5%] -translate-1/2', tilt)}>
            <div className="flex items-center gap-[2.3cqw]">
                {/* Where it came from */}
                <span className="relative z-1 grid aspect-square w-[16.5cqw] flex-none place-items-center rounded-full bg-white shadow-[0_2cqw_4cqw_-1cqw_rgba(40,40,40,.3)]">
                    <ChannelLogo channel={channel} />
                    <span className="sr-only">{channel}</span>
                </span>
                {/* Guest and answer */}
                <div className="flex h-[30cqw] flex-1 items-center gap-[4.5cqw] rounded-[4.5cqw] bg-[linear-gradient(135deg,#f4f2f0,#fffdfb_40%)] pl-[4.2cqw] shadow-[4cqw_7cqw_9cqw_-2cqw_rgba(40,40,40,.34)]">
                    <FeedImage alt={t('name')} className="aspect-square w-[18.5cqw] rounded-full object-cover" name={face} sizes="70px" />
                    <div>
                        <b className="block text-[4.7cqw] leading-[1.15] font-semibold text-[#1d2433]">{t('name')}</b>
                        <small className="block text-[3.7cqw] leading-[1.45] text-[#8d8d90]">{t('ago')}</small>
                        <span
                            className={cn(
                                'mt-[.6cqw] flex h-[9.8cqw] w-fit items-center gap-[4cqw] rounded-full pr-[5.5cqw] pl-[4.5cqw] text-[4.6cqw] leading-none font-medium whitespace-nowrap',
                                isNo ? 'bg-[#ffe1e0] text-[#c9252b]' : 'bg-[#e0f1dd] text-[#0f5a22]',
                            )}
                        >
                            <svg
                                aria-hidden="true"
                                className="size-[4.8cqw]"
                                fill="none"
                                stroke="currentColor"
                                strokeLinecap="round"
                                strokeWidth="2.6"
                                viewBox="0 0 24 24"
                            >
                                <path d={isNo ? 'M4 4l16 16M20 4L4 20' : 'M3 13l6 6L21 5'} />
                            </svg>
                            {t('answer')}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Five answers from five apps. Each flies into the list, and leaves its shadow behind.
export function RsvpAnswers() {
    return ANSWERS.map((answer) => {
        const { appears, leaves } = ANSWER_TIMES[answer.guest];
        return (
            <div className={cn('absolute z-3 w-[58cqw] min-[901px]:w-[25cqw]', answer.className)} key={answer.guest}>
                <div aria-hidden="true" className="absolute inset-0 opacity-16 grayscale">
                    <AnswerCard answer={answer} />
                </div>
                <FeedLoop className="absolute inset-0" play={['answerCard', appears, leaves]}>
                    <AnswerCard answer={answer} />
                </FeedLoop>
            </div>
        );
    });
}
