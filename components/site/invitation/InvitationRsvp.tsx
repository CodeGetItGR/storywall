import { INVITATION_RICH, type InvitationText } from '@/components/site/invitation/richText';
import { RsvpOneList } from '@/components/site/invitation/RsvpOneList';
import { RsvpPhones } from '@/components/site/invitation/RsvpPhones';
import { RsvpScattered } from '@/components/site/invitation/RsvpScattered';
import { SiteAnchor } from '@/components/site/shared/SiteAnchor';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_FOCUS, SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { landingClickAttributes, landingSectionAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import { INVITATION_DEMO_HREF, INVITATION_SECTION } from '@/lib/site/invitationPage';
import { cn } from '@/lib/utils';

const LINK = cn('hover:underline', SITE_FOCUS);

export function InvitationRsvp({ locale, t }: { locale: Locale; t: InvitationText }) {
    return (
        <section
            {...landingSectionAttributes('feature_details')}
            className={cn(SITE_WRAP, 'pt-14.5 pb-5 text-center min-[901px]:pt-17.5 min-[901px]:pb-9.5')}
            id={INVITATION_SECTION.rsvp}
        >
            {/* Heading */}
            <p className="mb-4 text-[12px] leading-none font-bold tracking-[.16em] text-[#e8615f] uppercase">{t('rsvp.eyebrow')}</p>
            <h2 className={cn(SITE_SERIF, 'text-[36px] leading-[1.06] font-normal tracking-[-.015em] min-[901px]:text-[clamp(36px,4vw,56px)]')}>
                {t.rich('rsvp.heading', { ...INVITATION_RICH, g: (chunks) => <SiteGradient block>{chunks}</SiteGradient> })}
            </h2>
            <p className="mx-auto mt-5.5 max-w-155 text-[17px] leading-[1.5] text-[#6e6e73] min-[901px]:text-[19px]">{t('rsvp.intro')}</p>
            <p className="mt-5.5 flex flex-wrap justify-center gap-x-5.5 gap-y-2.5 text-[16px] font-semibold text-[#e8615f] min-[901px]:gap-x-6.5">
                <SiteAnchor
                    className={LINK}
                    href={routes.events.new({ product: 'INVITATION' })}
                    {...landingClickAttributes({ event: 'create', placement: 'rsvp' })}
                >
                    {t('rsvp.try')} <span aria-hidden="true">›</span>
                </SiteAnchor>
                <a className={LINK} href={INVITATION_DEMO_HREF} {...landingClickAttributes({ event: 'demo', placement: 'rsvp' })}>
                    {t('rsvp.demo')} <span aria-hidden="true">›</span>
                </a>
            </p>
            {/* From the guest's answer to the host's numbers */}
            <RsvpPhones locale={locale} t={t} />
            {/* Without and with StoryWall */}
            <div className="mt-5 grid gap-5 text-left min-[901px]:grid-cols-2">
                <RsvpScattered t={t} />
                <RsvpOneList t={t} />
            </div>
        </section>
    );
}
