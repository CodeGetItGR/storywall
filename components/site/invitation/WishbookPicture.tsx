import { ArrowDown, Globe, Volume2 } from 'lucide-react';

import type { InvitationText } from '@/components/site/invitation/richText';
import { WishbookPages } from '@/components/site/invitation/WishbookPages';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import { SitePhone } from '@/components/site/shared/SitePhone';
import type { Locale } from '@/i18n/config';
import { EXTRA_VOICE, voiceBar } from '@/lib/site/motion/invitation';
import { siteScreen } from '@/lib/site/screens';

const BARS = ['h-[1.5cqw]', 'h-[2.8cqw]', 'h-[2cqw]', 'h-[3.5cqw]', 'h-[2.4cqw]', 'h-[3.1cqw]', 'h-[1.7cqw]', 'h-[1.1cqw]'];

// The printed book, the same wishes on a phone, and the three ways to keep them: PDF, voice, online.
export function WishbookPicture({ locale, t }: { locale: Locale; t: InvitationText }) {
    return (
        <SiteMotion className="[container-type:inline-size] relative aspect-[1000/1139] w-full max-w-68.5">
            {/* Book: decoration, its wishes are on the phone too */}
            <WishbookPages t={t} />
            {/* The wishes on a phone */}
            <SitePhone
                alt={t('extras.cards.wishbook.alt')}
                className="absolute top-[25.8%] left-[17.3%] w-[37.4%]"
                screen={siteScreen('wishbook', locale)}
                sizes="105px"
            />
            {/* PDF, voice, online: decoration */}
            <div aria-hidden="true" className="text-[#d8161d]">
                <span className="absolute top-[2%] left-[31%] grid h-[12.2cqw] w-[10cqw] place-items-end justify-center rounded-[1.4cqw] rounded-tr-[3cqw] bg-[#d8161d] pb-[1.4cqw] text-[3.2cqw] leading-none font-bold text-white">
                    PDF
                </span>
                <Loop
                    className="absolute top-[15%] left-[33.5%] grid size-[4.8cqw] place-items-center rounded-full bg-[#4fdc9b] text-white"
                    move={EXTRA_VOICE.download}
                >
                    <ArrowDown className="size-[3.2cqw]" strokeWidth={3} />
                </Loop>
                <Volume2 className="absolute top-[58%] left-[3%] size-[10.5cqw] fill-current" />
                <Loop
                    className="absolute top-[60%] left-[13%] h-[6cqw] w-[3cqw] rounded-r-full border-r-[.8cqw] border-current"
                    move={EXTRA_VOICE.near}
                />
                <Loop
                    className="absolute top-[60%] left-[13%] h-[6cqw] w-[3cqw] rounded-r-full border-r-[.8cqw] border-current"
                    move={EXTRA_VOICE.far}
                />
                <Loop
                    className="absolute top-[50%] left-[2%] flex h-[6cqw] w-[16.5cqw] items-center justify-center gap-[.7cqw] rounded-full bg-white shadow-[0_2cqw_4cqw_-1cqw_rgba(40,35,30,.35)]"
                    move={EXTRA_VOICE.bubble}
                >
                    {BARS.map((height, index) => (
                        <Loop as="span" className={`${height} w-[.7cqw] rounded-full bg-[#d8161d]`} key={height} move={voiceBar(index * 0.17)} />
                    ))}
                </Loop>
                <Globe className="absolute top-[70%] left-[70.5%] size-[11cqw]" strokeWidth={2.2} />
            </div>
        </SiteMotion>
    );
}
