import { EditorCard } from '@/components/site/invitation/EditorCard';
import { LinkCard } from '@/components/site/invitation/LinkCard';
import { PaperCard } from '@/components/site/invitation/PaperCard';
import { INVITATION_RICH, type InvitationText } from '@/components/site/invitation/richText';
import { RsvpCard } from '@/components/site/invitation/RsvpCard';
import { FIRST_FEATURES, MORE_FEATURES, SmallFeatures } from '@/components/site/invitation/SmallFeatures';
import { StyleCard } from '@/components/site/invitation/StyleCard';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_FOCUS, SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { landingSectionAttributes } from '@/lib/landingTracking';
import { INVITATION_SECTION } from '@/lib/site/invitationPage';
import { cn } from '@/lib/utils';

type InvitationFeaturesProps = { locale: Locale; t: InvitationText; themes: readonly InvitationThemeCardDto[] };

export function InvitationFeatures({ locale, t, themes }: InvitationFeaturesProps) {
    return (
        <section {...landingSectionAttributes('features')} className={cn(SITE_WRAP, 'pt-10 pb-9 min-[901px]:pt-17.5 min-[901px]:pb-14')}>
            {/* Heading */}
            <div className={cn(SITE_SERIF, 'mb-8 text-center min-[901px]:mb-14')}>
                <h2 className="text-[32px] leading-[1.1] font-bold min-[901px]:text-[clamp(32px,3vw,40px)]" id={INVITATION_SECTION.features}>
                    <SiteGradient>{t('features.heading')}</SiteGradient>
                </h2>
                <p className="mt-1.5 text-[22px] leading-[1.25] min-[901px]:text-[clamp(22px,2.2vw,30px)] max-[900px]:[&>br]:hidden">
                    {t.rich('features.intro', INVITATION_RICH)}
                </p>
            </div>
            <div className="grid grid-cols-2 gap-4 min-[901px]:grid-cols-12">
                {/* Editor */}
                <EditorCard locale={locale} t={t} />
                {/* RSVP */}
                <RsvpCard locale={locale} t={t} />
                {/* What the invitation holds */}
                <SmallFeatures features={FIRST_FEATURES} t={t} />
                {/* Styles */}
                <StyleCard locale={locale} t={t} themes={themes} />
                {/* One link */}
                <LinkCard t={t} />
                {/* And more */}
                <SmallFeatures features={MORE_FEATURES} t={t} />
                {/* Paper */}
                <PaperCard t={t} />
            </div>
            {/* To the extras */}
            <p className="mt-9 text-center">
                <a className={cn('text-[17px] font-semibold text-[#e8615f] hover:underline', SITE_FOCUS)} href={`#${INVITATION_SECTION.extras}`}>
                    {t('features.more')} <span aria-hidden="true">↓</span>
                </a>
            </p>
        </section>
    );
}
