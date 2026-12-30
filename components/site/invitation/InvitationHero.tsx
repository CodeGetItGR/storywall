import { HeroPhones } from '@/components/site/invitation/HeroPhones';
import { HeroStrip } from '@/components/site/invitation/HeroStrip';
import { HeroWord } from '@/components/site/invitation/HeroWord';
import { INVITATION_RICH, type InvitationText } from '@/components/site/invitation/richText';
import { SecondarySpark } from '@/components/site/invitation/SecondarySpark';
import { SiteButton } from '@/components/site/shared/SiteButton';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { landingClickAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import { INVITATION_DEMO_HREF, type MarqueeItem } from '@/lib/site/invitationPage';
import type { SitePrice } from '@/lib/site/prices';
import { cn } from '@/lib/utils';

type InvitationHeroProps = { locale: Locale; marquee: MarqueeItem[]; price: SitePrice | null; t: InvitationText };

export function InvitationHero({ locale, marquee, price, t }: InvitationHeroProps) {
    return (
        <section className="relative bg-[linear-gradient(100deg,#fff1d4_0%,#fdf1e2_50%,#fbe4e4_100%)] pb-17.5 min-[901px]:mx-auto min-[901px]:mt-1 min-[901px]:min-h-158 min-[901px]:w-[min(var(--site-w),100%-32px)] min-[901px]:rounded-[40px] min-[901px]:pb-0">
            {/* Words */}
            <div className="relative z-1 px-5 pt-7.5 min-[901px]:w-[58%] min-[901px]:px-0 min-[901px]:pt-19.5 min-[901px]:pb-30 min-[901px]:pl-[clamp(40px,100vw-888px,112px)]">
                <p className="mb-5 flex items-baseline gap-2 text-[14px] leading-none font-bold">
                    {t('hero.for')} <HeroWord words={t.raw('hero.words') as string[]} />
                </p>
                <h1
                    className={cn(
                        SITE_SERIF,
                        'mb-6.5 text-[38px] leading-[1.08] font-normal tracking-[-.005em] min-[901px]:mb-8.5 min-[901px]:text-[clamp(40px,4.2vw,54px)]',
                    )}
                >
                    {t.rich('h1', {
                        ...INVITATION_RICH,
                        g: (chunks) => <SiteGradient className="inline-block pb-1.5">{chunks}</SiteGradient>,
                    })}
                </h1>
                <p className="mb-6.5 max-w-88.75 text-[15px] leading-[1.7] min-[901px]:mb-10 min-[901px]:leading-[2]">{t('hero.lead')}</p>
                {/* Create, or see one */}
                <div className="flex flex-wrap gap-3.5">
                    <SiteButton
                        arrow
                        spark
                        href={routes.events.new({ product: 'INVITATION' })}
                        size="product"
                        variant="primary"
                        {...landingClickAttributes({ event: 'create', placement: 'hero' })}
                    >
                        {t('hero.try')}
                    </SiteButton>
                    <SiteButton
                        arrow
                        href={INVITATION_DEMO_HREF}
                        size="product"
                        variant="secondary"
                        {...landingClickAttributes({ event: 'demo', placement: 'hero' })}
                    >
                        <SecondarySpark />
                        {t('hero.example')}
                    </SiteButton>
                </div>
                {/* Price */}
                <p className="mt-5 text-[18px] leading-[1.4] font-medium text-[#4a4a4f]">
                    {t('hero.free')}
                    {price && (
                        <>
                            {' · '}
                            {price.from && `${t('price.from')} `}
                            <b className="ml-0.5 text-[24px] leading-none text-[#141414]">{price.label}</b>
                        </>
                    )}
                </p>
            </div>
            {/* Two invitations */}
            <HeroPhones locale={locale} t={t} />
            {/* Event types and features */}
            <HeroStrip items={marquee} t={t} />
        </section>
    );
}
