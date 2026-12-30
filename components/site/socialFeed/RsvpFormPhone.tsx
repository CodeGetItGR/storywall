import { useLocale, useTranslations } from 'next-intl';

import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import { PhoneScreen } from '@/components/site/socialFeed/PhoneScreen';
import type { Locale } from '@/i18n/config';
import { siteScreen } from '@/lib/site/screens';
import { cn } from '@/lib/utils';

// The form's two answers.
const YES = 'absolute top-[36.9cqw] left-[7.1cqw] h-[12.3cqw] w-[41.8cqw] rounded-full';
const NO = 'absolute top-[36.9cqw] left-[51cqw] h-[12.3cqw] w-[41.8cqw] rounded-full';
const ANSWER = 'flex items-center justify-center gap-[2cqw] border-[.5cqw] text-[3.8cqw] leading-none font-semibold';

function AnswerIcon({ d }: { d: string }) {
    return (
        <svg
            className="size-[4.2cqw]"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
        >
            <circle cx="12" cy="12" r="9.5" />
            <path d={d} />
        </svg>
    );
}

// The guest's form: "Yes" is pressed for each guest who comes, "No" for the one who doesn't.
export function RsvpFormPhone({ alt }: { alt: string }) {
    const t = useTranslations('SiteSocialFeed.rsvp');

    return (
        <PhoneScreen alt={alt} screen={siteScreen('rsvp-form', useLocale() as Locale)}>
            <FeedLoop className={cn(YES, 'bg-[#23c088]')} play="YES_PRESS" />
            <FeedLoop className={cn(YES, ANSWER, 'border-[#ece2d5] bg-white text-[#7d746c]')} play="NO_CHOSEN">
                <AnswerIcon d="M8 12.3l2.8 2.8 5.4-5.8" />
                {t('yes')}
            </FeedLoop>
            <FeedLoop className={cn(NO, 'bg-[#ee5a50]')} play="NO_PRESS" />
            <FeedLoop className={cn(NO, ANSWER, 'border-[#ee6a60] bg-[#fdeeec] text-[#c8352f]')} play="NO_CHOSEN">
                <AnswerIcon d="M9 9l6 6M15 9l-6 6" />
                {t('no')}
            </FeedLoop>
        </PhoneScreen>
    );
}
