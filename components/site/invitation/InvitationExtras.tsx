import { Fragment } from 'react';

import { ExtraCard } from '@/components/site/invitation/ExtraCard';
import { ExtrasBundle } from '@/components/site/invitation/ExtrasBundle';
import { INVITATION_RICH, type InvitationText } from '@/components/site/invitation/richText';
import { SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { INVITATION_SECTION, type InvitationExtra } from '@/lib/site/invitationPage';
import type { SiteBundle } from '@/lib/site/prices';
import { cn } from '@/lib/utils';

const BETWEEN = ['min-[901px]:left-[calc((100%-40px)/3-7px)]', 'min-[901px]:left-[calc((100%-40px)*2/3+13px)]'];

type InvitationExtrasProps = { bundle: SiteBundle | null; extras: InvitationExtra[]; locale: Locale; t: InvitationText };

// What can be added to an invitation, and the price of everything together.
export function InvitationExtras({ bundle, extras, locale, t }: InvitationExtrasProps) {
    return (
        <section className={cn(SITE_WRAP, 'pt-16 pb-2.5 text-center min-[901px]:pt-22.5')} id={INVITATION_SECTION.extras}>
            {/* Heading */}
            <p className="mb-9 flex items-center gap-4.5 text-[12px] leading-none font-bold tracking-[.14em] text-[#e8615f] uppercase">
                <span aria-hidden="true" className="h-px flex-1 bg-[linear-gradient(90deg,transparent,#efc2b2)]" />
                <span className="rounded-full border border-[#f1cbbd] bg-white px-4.5 py-2.25">
                    <span aria-hidden="true">✦ </span>
                    {t('extras.eyebrow')}
                </span>
                <span aria-hidden="true" className="h-px flex-1 bg-[linear-gradient(90deg,#efc2b2,transparent)]" />
            </p>
            <h2 className={cn(SITE_SERIF, 'mx-auto max-w-250 text-[36px] leading-[1.06] font-normal tracking-[-.015em] min-[901px]:text-[56px]')}>
                {t.rich('extras.heading', INVITATION_RICH)}
            </h2>
            <p className="mx-auto mt-5 max-w-155 text-[17px] leading-[1.5] text-[#6e6e73] min-[901px]:text-[19px] [&>b]:text-[#141414]">
                {t.rich('extras.intro', INVITATION_RICH)}
            </p>
            {/* Three products, with a plus between them */}
            <div className="relative mt-11 grid gap-5 text-left min-[901px]:grid-cols-3">
                {extras.map((extra, index) => (
                    <Fragment key={extra.key}>
                        {index > 0 && (
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'relative z-2 -my-6.75 grid size-8.5 place-items-center justify-self-center rounded-full bg-[linear-gradient(135deg,#f26c6e,#ffb347)] text-[24px] leading-none text-white shadow-[0_0_0_5px_#fff] min-[901px]:absolute min-[901px]:top-1/2 min-[901px]:my-0 min-[901px]:-mt-4.25',
                                    BETWEEN[index - 1],
                                )}
                            >
                                +
                            </span>
                        )}
                        <ExtraCard extra={extra} locale={locale} t={t} />
                    </Fragment>
                ))}
            </div>
            <p className="mt-5.5 px-2 text-[16px] leading-[1.4] text-[#555] [&>b]:text-[#141414]">
                <svg
                    aria-hidden="true"
                    className="mr-1.5 inline-block size-5.5 fill-none stroke-[#2b9a55] stroke-2 align-[-5px] min-[901px]:mr-2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    viewBox="0 0 24 24"
                >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 8v8M8 12h8" />
                </svg>
                {t.rich('extras.add', INVITATION_RICH)}
            </p>
            {/* Everything together */}
            {bundle && <ExtrasBundle bundle={bundle} t={t} />}
        </section>
    );
}
