import { ExtraCard } from '@/components/site/invitation/ExtraCard';
import { ExtraCards } from '@/components/site/invitation/ExtraCards';
import { ExtrasBundle } from '@/components/site/invitation/ExtrasBundle';
import { INVITATION_RICH, type InvitationText } from '@/components/site/invitation/richText';
import { SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import { WhenOffered } from '@/components/site/shared/WhenOffered';
import type { Locale } from '@/i18n/config';
import { INVITATION_EXTRAS, INVITATION_SECTION, type InvitationExtraHrefs } from '@/lib/site/invitationPage';
import { cn } from '@/lib/utils';

type InvitationExtrasProps = { hrefs: InvitationExtraHrefs; locale: Locale; t: InvitationText };

// What can be added to an invitation, and the price of everything together.
export function InvitationExtras({ hrefs, locale, t }: InvitationExtrasProps) {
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
            {/* The products */}
            <ExtraCards
                items={INVITATION_EXTRAS.map(({ key, product }) => ({
                    product,
                    card: <ExtraCard href={hrefs[key] ?? null} locale={locale} name={key} product={product} t={t} />,
                }))}
            />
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
            <WhenOffered product="ALL">
                <ExtrasBundle t={t} />
            </WhenOffered>
        </section>
    );
}
