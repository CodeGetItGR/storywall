import { FEATURE_CARD, FEATURE_TEXT, FeatureHead } from '@/components/site/invitation/FeatureCard';
import type { InvitationText } from '@/components/site/invitation/richText';
import { RsvpCount } from '@/components/site/invitation/RsvpCount';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import { SITE_FOCUS, SITE_TAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { INVITATION_SECTION } from '@/lib/site/invitationPage';
import { REPLY_CHIPS } from '@/lib/site/motion/invitation';
import { cn } from '@/lib/utils';

const REPLIES = [
    { key: 'yesTwo', move: REPLY_CHIPS.first, mark: '✓', color: 'text-[#2e5e35]' },
    { key: 'no', move: REPLY_CHIPS.second, mark: '✕', color: 'text-[#b3423b]' },
    { key: 'yesThree', move: REPLY_CHIPS.third, mark: '✓', color: 'text-[#2e5e35]' },
];

export function RsvpCard({ locale, t }: { locale: Locale; t: InvitationText }) {
    return (
        <article
            className={cn(
                FEATURE_CARD,
                'bg-[linear-gradient(150deg,#ddd5f8_0%,#ebeefc_50%,#d2e9f9_100%)] min-[901px]:col-span-5 min-[901px]:min-h-75',
            )}
        >
            <SiteMotion className="flex flex-col">
                {/* Words */}
                <FeatureHead
                    className="min-[901px]:max-w-[calc(100%-150px)] min-[1061px]:max-w-[calc(100%-200px)]"
                    icon="ok"
                    shineDelay={1.2}
                    title={t('features.rsvp.title')}
                />
                <p className={cn(FEATURE_TEXT, 'min-[901px]:max-w-[calc(100%-150px)] min-[1061px]:max-w-[calc(100%-200px)]')}>
                    {t('features.rsvp.text')}
                </p>
                <ul className="mt-3.5 flex flex-wrap gap-2 min-[901px]:max-w-[calc(100%-145px)] min-[1061px]:max-w-[calc(100%-180px)]">
                    {REPLIES.map(({ color, key, mark, move }) => (
                        <Loop
                            as="li"
                            className={cn(
                                'rounded-full bg-white px-3.5 py-1.75 text-[13px] font-bold shadow-[0_8px_16px_-12px_rgba(0,0,0,.35)]',
                                color,
                            )}
                            key={key}
                            move={move}
                        >
                            <span aria-hidden="true">{mark} </span>
                            {t(`features.rsvp.${key}`)}
                        </Loop>
                    ))}
                </ul>
                {/* The guest list counting */}
                <RsvpCount locale={locale} t={t} />
            </SiteMotion>
            <a
                className={cn(
                    'relative mt-5 inline-block text-[15px] font-bold text-[#e8615f] hover:underline min-[901px]:mt-3 min-[1061px]:absolute min-[1061px]:bottom-5.5 min-[1061px]:left-6 min-[1061px]:m-0',
                    SITE_FOCUS,
                    SITE_TAP,
                )}
                href={`#${INVITATION_SECTION.rsvp}`}
            >
                {t('features.rsvp.more')} <span aria-hidden="true">↓</span>
            </a>
        </article>
    );
}
