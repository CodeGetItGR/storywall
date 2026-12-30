import { useLocale, useTranslations } from 'next-intl';

import { ShowcaseStage } from '@/components/site/shared/ShowcaseStage';
import { SiteButton } from '@/components/site/shared/SiteButton';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { getInvitationCataloguePath } from '@/i18n/publicLocale';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { landingSectionAttributes } from '@/lib/landingTracking';
import { showsSaveMyDate } from '@/lib/saveMyDateRelease';
import { SITE_SECTION } from '@/lib/site/links';
import { showcaseOccasions } from '@/lib/site/showcase';
import type { TryDesigns } from '@/lib/site/tryDesign';
import { cn } from '@/lib/utils';

type SiteShowcaseProps = {
    // The two boards open it with different words.
    page: 'home' | 'invitation';
    themes: readonly InvitationThemeCardDto[];
    tryDesigns: TryDesigns;
};

// The real invitation designs, by event type. Left out when there is none.
export function SiteShowcase({ page, themes, tryDesigns }: SiteShowcaseProps) {
    const t = useTranslations('SiteShared.showcase');
    const locale = useLocale() as Locale;
    const occasions = showcaseOccasions(themes);
    if (occasions.length === 0) return null;
    const canTry = occasions.some(({ eventType }) => eventType in tryDesigns);
    const isHome = page === 'home';

    return (
        <section
            {...landingSectionAttributes('themes')}
            className={cn('text-center', isHome ? 'mt-11 pt-8.5 pb-8.5 min-[901px]:pt-9.5' : 'pt-6.5 pb-7.5 min-[901px]:pt-16 min-[901px]:pb-10')}
            id={SITE_SECTION.showcase}
        >
            {/* Heading. On the home page the header's "Occasions" link opens it too. */}
            {isHome ? (
                <div id={SITE_SECTION.occasions}>
                    <p className="text-[14px] tracking-[.02em] uppercase min-[901px]:text-[13.5px]">{t('home.eyebrow')}</p>
                    <h2
                        className={cn(
                            SITE_SERIF,
                            'mt-3.5 mb-2 px-5 text-[32px] leading-[1.15] font-normal text-balance min-[901px]:text-[clamp(30px,3.6vw,42px)]',
                        )}
                    >
                        {t.rich('home.heading', { g: (chunks) => <span className="text-[#d9505f]">{chunks}</span> })}
                    </h2>
                    <p className="px-5 text-[14px] leading-[1.45] min-[901px]:text-[13.5px] min-[901px]:leading-[1.55]">
                        {t('home.intro')}
                        <br />
                        {t.rich('home.change', { b: (chunks) => <b>{chunks}</b> })}
                    </p>
                </div>
            ) : (
                <div className="px-5 min-[901px]:mb-12.5">
                    <h2 className="text-[30px] leading-[1.1] font-bold min-[901px]:text-[clamp(32px,3vw,40px)]">
                        <SiteGradient>{t('invitation.heading')}</SiteGradient>
                    </h2>
                    <p className={cn(SITE_SERIF, 'mt-2 text-[18px] min-[901px]:text-[clamp(22px,2.2vw,30px)]')}>{t('invitation.intro')}</p>
                </div>
            )}
            {/* The designs */}
            <ShowcaseStage occasions={occasions} tryDesigns={canTry ? tryDesigns : null} />
            {/* Every design: its page isn't live everywhere yet */}
            {showsSaveMyDate() && (
                <SiteButton
                    arrow
                    spark
                    className={cn(
                        'mt-5.5 mb-2.5 min-[901px]:h-12.5 min-[901px]:px-6 min-[901px]:text-[15px] [&>svg]:size-4.5',
                        canTry && 'border border-black/12',
                    )}
                    href={getInvitationCataloguePath(locale)}
                    size="home"
                    variant={canTry ? 'secondary' : 'primary'}
                >
                    {t('all')}
                </SiteButton>
            )}
        </section>
    );
}
