import { useTranslations } from 'next-intl';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import { cn } from '@/lib/utils';

const CARD =
    'flex items-center gap-2.5 rounded-[22px] bg-white px-3.25 py-3 whitespace-nowrap shadow-[0_26px_44px_-22px_rgba(30,80,80,.5),0_2px_8px_rgba(30,80,80,.07)] min-[901px]:gap-3.25 min-[901px]:px-3.75 min-[901px]:py-3.25';
const BUTTON = 'relative block h-9 overflow-hidden rounded-[20px] text-center text-[13px] leading-[36px] font-bold';
const LABEL = 'relative flex h-9 items-center justify-center gap-1.25';

// Someone without a photo.
export function StrangerFace({ className }: { className: string }) {
    return (
        <span className={cn('grid flex-none place-items-center rounded-full bg-[#e4e1de]', className)}>
            <svg aria-hidden="true" className="w-[62%]" fill="#a9a39e" viewBox="0 0 24 24">
                <circle cx="12" cy="8.5" r="4" />
                <path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7" />
            </svg>
        </span>
    );
}

function Person({ name, role }: { name: string; role: string }) {
    return (
        <p className="text-[13.5px] leading-[1.3] text-[#857b74]">
            <b className={cn(SITE_SERIF, 'block text-[20px] leading-[1.2] font-normal text-[#141414]')}>{name}</b>
            <span className="block">{role}</span>
        </p>
    );
}

// The guest who becomes a co-host at the press of a button.
export function CohostCard() {
    const t = useTranslations('SiteSocialFeed.host.makeCohost');

    return (
        <div className="absolute top-[212.5px] left-1/2 z-2 -ml-[158.2px] origin-top-left scale-92 min-[901px]:top-63.25 min-[901px]:left-32 min-[901px]:ml-0 min-[901px]:scale-100 min-[901px]:max-[1081px]:left-24">
            <FeedLoop className={CARD} play="COHOST_CARD">
                <FeedImage
                    alt={t('name')}
                    className="block size-13 max-w-full flex-none rounded-full object-cover"
                    name="face-katerina"
                    sizes="52px"
                />
                <Person name={t('name')} role={t('role')} />
                <FeedLoop as="span" className={cn(BUTTON, 'w-38 bg-[#fdeee6] min-[901px]:w-40')} play="COHOST_PRESS">
                    <FeedLoop as="span" className="absolute inset-0 bg-[#e2f6ee]" play="COHOST_GREEN" />
                    <FeedLoop as="span" className="block h-full" play="COHOST_WORDS">
                        <span className={cn(LABEL, 'text-[#c25b3a]')}>{t('action')}</span>
                        <span className={cn(LABEL, 'text-[#14806a]')}>
                            <svg
                                aria-hidden="true"
                                className="size-4.25"
                                fill="none"
                                stroke="currentColor"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="3"
                                viewBox="0 0 24 24"
                            >
                                <path d="M6 12.5l4 4 8-9" />
                            </svg>
                            {t('done')}
                        </span>
                    </FeedLoop>
                </FeedLoop>
            </FeedLoop>
        </div>
    );
}

// The stranger who is taken out.
export function RemoveCard() {
    const t = useTranslations('SiteSocialFeed.host.remove');

    return (
        <div className="absolute top-[303.6px] right-[7.4px] z-2 origin-top-right scale-92 min-[901px]:top-86.25 min-[901px]:right-auto min-[901px]:left-42 min-[901px]:scale-100 min-[901px]:max-[1081px]:left-32.5">
            <FeedLoop className={CARD} play="REMOVE_CARD">
                <StrangerFace className="size-13" />
                <Person name={t('name')} role={t('role')} />
                <FeedLoop as="span" className={cn(BUTTON, 'w-26 bg-[#fde3e4] text-[#d9414f]')} play="REMOVE_PRESS">
                    {t('action')}
                    <FeedLoop as="span" aria-hidden="true" className="absolute inset-0 bg-[#e9505e] text-white" play="REMOVE_RED">
                        {t('action')}
                    </FeedLoop>
                </FeedLoop>
            </FeedLoop>
        </div>
    );
}
