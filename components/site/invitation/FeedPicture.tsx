import { Music } from 'lucide-react';

import type { InvitationText } from '@/components/site/invitation/richText';
import { SmallPrint } from '@/components/site/invitation/SmallPrint';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import { SitePhone } from '@/components/site/shared/SitePhone';
import type { Locale } from '@/i18n/config';
import { EXTRA_HEARTS } from '@/lib/site/motion/invitation';
import { siteScreen } from '@/lib/site/screens';
import { cn } from '@/lib/utils';

const EMOJI = [
    { name: 'love', place: 'left-[1.5%] top-[30%] w-[8.5%]' },
    { name: 'fire', place: 'left-[2.4%] top-[45%] w-[6.5%]' },
    { name: 'music', place: 'left-[83%] top-[32%] w-[8.5%]' },
    { name: 'heart', place: 'left-[84%] top-[70%] w-[6%]' },
];
const FACE = 'bg-cover bg-center rounded-full border-[.4cqw] border-white';
const HEARTS = [EXTRA_HEARTS.first, EXTRA_HEARTS.second, EXTRA_HEARTS.third];

// The feed on a phone, a post behind it, and what guests leave on it floating around.
export function FeedPicture({ locale, t }: { locale: Locale; t: InvitationText }) {
    return (
        <SiteMotion className="[container-type:inline-size] relative aspect-[1000/977] w-full max-w-81.5">
            {/* A post, behind */}
            <SitePhone
                alt={t('extras.cards.socialFeed.secondAlt')}
                className="absolute top-[4.3%] left-[45%] w-[38%]"
                screen={siteScreen('feed-post', locale)}
                sizes="124px"
            />
            <span aria-hidden="true">
                <SmallPrint className="top-[54%] left-0 h-[23cqw] w-[20cqw] -rotate-9 pt-[4cqw]" photo="party" />
            </span>
            {/* The feed */}
            <SitePhone
                alt={t('extras.cards.socialFeed.alt')}
                className="absolute top-0 left-[12.5%] w-[41.8%]"
                screen={siteScreen('feed-top', locale)}
                sizes="137px"
            />
            {/* Faces, reactions and cards: decoration */}
            <div aria-hidden="true">
                <span
                    className="absolute top-[13%] left-[1.8%] size-[12cqw] rounded-full border-[.6cqw] border-white bg-cover bg-center outline-[.5cqw] outline-[#f26c6e]"
                    style={{ backgroundImage: 'url(/site/invitation/photo-friends.webp)' }}
                />
                {EMOJI.map(({ name, place }) => (
                    <span
                        className={cn('absolute aspect-square bg-contain bg-center bg-no-repeat', place)}
                        key={name}
                        style={{ backgroundImage: `url(/site/invitation/emoji-${name}.webp)` }}
                    />
                ))}
                {/* A song */}
                <span className="absolute top-[45%] left-[74%] flex h-[13cqw] w-[19.5cqw] -rotate-13 items-center justify-between rounded-[1.6cqw] bg-[linear-gradient(150deg,#b04a78,#f5745c_45%,#fb9a50)] px-[2cqw] text-white shadow-[0_2cqw_4cqw_-1cqw_rgba(40,35,30,.45)]">
                    <Bars className="bg-white/60" />
                    <Music className="size-[5cqw]" />
                </span>
                {/* A reaction */}
                <span className="absolute top-[58.5%] left-[57.5%] flex h-[7.5cqw] w-[32cqw] rotate-10 items-center gap-[2cqw] rounded-[2cqw] bg-white px-[1.8cqw] shadow-[0_2cqw_4cqw_-1cqw_rgba(40,35,30,.45)]">
                    <span
                        className="size-[4.5cqw] bg-contain bg-center bg-no-repeat"
                        style={{ backgroundImage: 'url(/site/invitation/emoji-heart.webp)' }}
                    />
                    <Bars className="flex-1 bg-[#d9d6d2]" />
                    <span className="flex">
                        <span className={cn(FACE, 'size-[5cqw]')} style={{ backgroundImage: 'url(/site/invitation/guest-katerina.webp)' }} />
                        <span
                            className={cn(FACE, '-ml-[1cqw] size-[5cqw]')}
                            style={{ backgroundImage: 'url(/site/invitation/guest-giorgos.webp)' }}
                        />
                    </span>
                </span>
                {/* A reply */}
                <span className="absolute top-[82%] left-[56.5%] flex h-[7.4cqw] w-[20cqw] -rotate-8 items-center gap-[1.4cqw] rounded-[1.2cqw] bg-white px-[1.4cqw] text-[1.7cqw] leading-none shadow-[0_2cqw_4cqw_-1cqw_rgba(40,35,30,.45)]">
                    <span className={cn(FACE, 'size-[4.6cqw]')} style={{ backgroundImage: 'url(/site/invitation/guest-theodora.webp)' }} />
                    <span>
                        <b className="block">{t('rsvp.without.cards.theodora.name')}</b>
                        <span className="mt-[.6cqw] block rounded-full bg-[#e3f1e4] px-[1cqw] py-[.6cqw] whitespace-nowrap text-[#2e5e35]">
                            ✓ {t('rsvp.without.cards.theodora.reply')}
                        </span>
                    </span>
                </span>
                {/* Hearts going up */}
                {HEARTS.map((move, index) => (
                    <Loop
                        className="absolute top-[62%] left-[59%] size-[5cqw] bg-contain bg-center bg-no-repeat"
                        key={index}
                        move={move}
                        style={{ backgroundImage: 'url(/site/invitation/emoji-heart.webp)' }}
                    />
                ))}
            </div>
        </SiteMotion>
    );
}

// Lines standing for words.
function Bars({ className }: { className: string }) {
    return (
        <span className="grid flex-1 gap-[1cqw]">
            <span className={cn('h-[1.1cqw] w-full rounded-full', className)} />
            <span className={cn('h-[.8cqw] w-2/3 rounded-full', className)} />
        </span>
    );
}
