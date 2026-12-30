import { useTranslations } from 'next-intl';

import { Logo } from '@/components/common/Logo';
import { SitePhoneFrame } from '@/components/site/shared/SitePhone';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop, FeedScene } from '@/components/site/socialFeed/FeedMotion';
import { CohostCard, RemoveCard, StrangerFace } from '@/components/site/socialFeed/HostCards';
import type { FeedFaceName } from '@/lib/site/socialFeed/pictures';
import { cn } from '@/lib/utils';

// The guests of the list, in its order. The third one is a stranger, without a photo.
const FACES: (FeedFaceName | null)[] = ['face-maria', 'face-katerina', null, 'face-andreas', 'face-danai', 'face-giorgos', 'face-eleni'];
const COHOST = 1;
const STRANGER = 2;

// The host's list of guests: one becomes a co-host, and a stranger is taken out.
export function HostPanel() {
    const t = useTranslations('SiteSocialFeed.host');
    const guests = t.raw('list') as { name: string; role: string }[];

    const row = (index: number) => {
        const { name, role } = guests[index];
        const face = FACES[index];
        return (
            <div className="relative flex h-15 items-center gap-2.75 border-b border-[#f2ece8] px-3.75 py-0" key={index}>
                {face ? (
                    <FeedImage alt={name} className="block size-10 max-w-full flex-none rounded-full object-cover" name={face} sizes="40px" />
                ) : (
                    <StrangerFace className="size-10" />
                )}
                <p className="text-[12px] leading-[1.3] text-[#857b74]">
                    <b className="block text-[14px] text-[#141414]">{name}</b>
                    {role}
                </p>
                <span className="ml-auto text-[9px] leading-none font-bold tracking-[1px] text-[#b9b1ab]">•••</span>
                {index === COHOST && (
                    <span className="absolute top-4.5 right-3">
                        <FeedLoop
                            as="span"
                            className="block rounded-[20px] bg-[#e2f6ee] px-2.25 py-1.25 text-[10.5px] leading-[1.3] font-bold text-[#14806a]"
                            play="COHOST_BADGE"
                        >
                            {t('cohost')}
                        </FeedLoop>
                    </span>
                )}
            </div>
        );
    };

    return (
        <FeedScene
            aria-label={t('panelLabel')}
            className="relative h-125 [zoom:1] min-[901px]:h-140"
            phoneRate={1.4}
            rate={1.2}
            role="img"
            start={0.4}
        >
            <div className="absolute top-0 left-1/2 -ml-41.75 h-181.25 w-97.25 min-[901px]:top-11 min-[901px]:left-10 min-[901px]:ml-0 min-[901px]:max-[1081px]:left-4">
                <SitePhoneFrame className="ml-2 w-79.5">
                    <div className="size-full overflow-hidden bg-white pt-4">
                        {/* Header */}
                        <Logo className="gap-1.5 pl-2.75" iconClassName="h-6.5 w-auto" wordmarkClassName="h-5.5 w-auto" />
                        <div className="px-4 pt-3 pb-0">
                            <small className="block text-[10px] leading-none font-semibold tracking-[.06em] text-[#9a918b] uppercase">
                                {t('panel')}
                            </small>
                            <b className={cn(SITE_SERIF, 'mt-1.25 block text-[22px] leading-[1.15] font-normal')}>{t('event')}</b>
                        </div>
                        <div className="mx-3.5 mt-3.25 mb-1.5 flex items-center justify-between rounded-[14px] bg-[#fbeee4] px-3.25 py-2.25 text-[13px]">
                            <b>{t('guests')}</b>
                            <span className="text-[#a5968b]">{t('search')}</span>
                        </div>
                        {/* Guests */}
                        {row(0)}
                        {row(COHOST)}
                        <FeedLoop play="STRANGER_LEAVES">{row(STRANGER)}</FeedLoop>
                        <FeedLoop play="LIST_CLOSES">{[3, 4, 5, 6].map(row)}</FeedLoop>
                    </div>
                </SitePhoneFrame>
            </div>
            <CohostCard />
            <RemoveCard />
        </FeedScene>
    );
}
