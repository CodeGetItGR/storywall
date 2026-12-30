import { useTranslations } from 'next-intl';

import { AnswerPill } from '@/components/site/socialFeed/AnswerPill';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';

// A guest's answer to the invitation.
export function HeroAnswer() {
    const t = useTranslations('SiteSocialFeed.rsvp.answers.theodora');

    return (
        <div className="absolute top-[33.4%] left-[36.8%] flex h-[25.8cqw] w-[70.8cqw] -translate-1/2 -rotate-9 items-center gap-[3.4cqw] rounded-[3.4cqw] bg-[linear-gradient(135deg,#f1efed,#fffdfb_40%)] pl-[5cqw] shadow-[5cqw_8cqw_9cqw_-2cqw_rgba(40,50,60,.32)]">
            <FeedImage alt={t('name')} className="size-[14.8cqw] rounded-full object-cover" name="face-theodora" sizes="28px" />
            <div>
                <b className="block text-[3.4cqw] leading-[1.15] font-semibold text-[#1d2433]">{t('name')}</b>
                <small className="block text-[2.8cqw] leading-[1.35] text-[#8d8d90]">{t('ago')}</small>
                <AnswerPill className="h-[7.2cqw] gap-[3cqw] pr-[5cqw] pl-[4cqw] text-[3.7cqw]">{t('answer')}</AnswerPill>
            </div>
        </div>
    );
}
