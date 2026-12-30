import type { ComponentType } from 'react';

import { FeedPicture } from '@/components/site/invitation/FeedPicture';
import { QrPicture } from '@/components/site/invitation/QrPicture';
import type { InvitationText } from '@/components/site/invitation/richText';
import { WishbookPicture } from '@/components/site/invitation/WishbookPicture';
import { SITE_FOCUS, SITE_SERIF } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { landingClickAttributes } from '@/lib/landingTracking';
import type { InvitationExtra, InvitationExtraKey } from '@/lib/site/invitationPage';
import { cn } from '@/lib/utils';

const LOOKS: Record<InvitationExtraKey, { background: string; Picture: ComponentType<{ locale: Locale; t: InvitationText }> }> = {
    socialFeed: { background: 'bg-[linear-gradient(150deg,#d4edf1_0%,#e6f3ec_55%,#f8f6dc_100%)]', Picture: FeedPicture },
    qr: { background: 'bg-[linear-gradient(160deg,#eef8f0_0%,#f4f2ee_50%,#fae6ee_100%)]', Picture: QrPicture },
    wishbook: { background: 'bg-[linear-gradient(160deg,#fbe6ec_0%,#fdeee9_45%,#fff9e4_100%)]', Picture: WishbookPicture },
};

export function ExtraCard({ extra, locale, t }: { extra: InvitationExtra; locale: Locale; t: InvitationText }) {
    const { amount, from, href, key } = extra;
    const { background, Picture } = LOOKS[key];
    const words = `extras.cards.${key}`;

    return (
        <article
            className={cn(
                'flex flex-col gap-2.5 overflow-hidden rounded-[26px] px-7 pt-5.5 pb-6.5 transition-[transform,box-shadow] duration-250 hover:-translate-y-0.75 hover:shadow-[0_14px_34px_rgba(20,20,20,.08)] motion-reduce:transform-none motion-reduce:transition-none',
                background,
            )}
        >
            {/* Picture */}
            <div className="-mx-2.5 mb-2 flex h-80 items-end justify-center overflow-hidden pb-1.5">
                <Picture locale={locale} t={t} />
            </div>
            {/* Words */}
            <p className="text-[11px] leading-none font-bold tracking-[.14em] text-[#86868b] uppercase">{t(`${words}.when`)}</p>
            <h3 className={cn(SITE_SERIF, 'text-[26px] leading-[1.1] font-bold')}>{t(`${words}.name`)}</h3>
            <p className="flex-1 text-[16px] leading-[1.45] text-[#555]">{t(`${words}.text`)}</p>
            {/* Price and page */}
            {(amount || href) && (
                <div className="mt-2 flex flex-col gap-4 border-t border-[rgba(20,20,20,.08)] pt-3.5">
                    {amount && (
                        <p className="text-[14px] leading-[1.2] text-[#555]">
                            {t('extras.withInvitation')}
                            <span className={cn(SITE_SERIF, 'mt-0.75 block text-[14px] leading-none')}>
                                {from && `${t('price.from')} `}
                                <b className="text-[24px] text-[#141414]">{amount}</b>
                            </span>
                        </p>
                    )}
                    {href && (
                        <a
                            className={cn(
                                'flex min-h-11.5 items-center justify-center gap-1 rounded-full border-[1.5px] border-[#e8615f] bg-white px-5 text-[15px] font-semibold text-[#e8615f] transition-colors duration-200 hover:bg-[#e8615f] hover:text-white',
                                SITE_FOCUS,
                            )}
                            href={href}
                            {...landingClickAttributes({ event: 'nav', placement: 'themes', target: key })}
                        >
                            {t('extras.more')}
                            <span className="sr-only">: {t(`${words}.name`)}</span>
                            <span aria-hidden="true">›</span>
                        </a>
                    )}
                </div>
            )}
        </article>
    );
}
