import { INVITATION_RICH, type InvitationText } from '@/components/site/invitation/richText';
import { SecondarySpark } from '@/components/site/invitation/SecondarySpark';
import { SiteButton } from '@/components/site/shared/SiteButton';
import { SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import { landingClickAttributes, landingSectionAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import { SITE_SECTION } from '@/lib/site/links';
import { cn } from '@/lib/utils';

const BUTTON = 'h-14 w-full px-7.5 text-[16px] min-[901px]:h-14 min-[901px]:w-auto min-[901px]:px-7.5 min-[901px]:text-[16px]';

// hasDesigns: whether the page shows designs for the second button to open.
export function InvitationClosing({ hasDesigns, t }: { hasDesigns: boolean; t: InvitationText }) {
    return (
        <section
            {...landingSectionAttributes('final_cta')}
            className={cn(
                SITE_WRAP,
                'relative mt-16 mb-5 overflow-hidden rounded-[26px] border border-[#f6d6cf] bg-[linear-gradient(120deg,#ffeedd_0%,#fde6e4_50%,#fbe1ec_100%)] px-5 py-14 text-center shadow-[0_30px_60px_-40px_rgba(242,108,110,.45)] min-[901px]:mt-25 min-[901px]:rounded-[36px] min-[901px]:px-8 min-[901px]:py-21',
            )}
        >
            {/* Light in two corners */}
            <span
                aria-hidden="true"
                className="absolute -top-40 -left-30 size-105 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,.85),rgba(255,255,255,0)_70%)]"
            />
            <span
                aria-hidden="true"
                className="absolute -right-35 -bottom-45 size-115 rounded-full bg-[radial-gradient(circle,rgba(255,190,120,.35),rgba(255,190,120,0)_70%)]"
            />
            {/* Words */}
            <div className="relative">
                <h2
                    className={cn(
                        SITE_SERIF,
                        'mx-auto max-w-225 text-[34px] leading-[1.08] font-normal tracking-[-.015em] min-[901px]:text-[clamp(34px,4vw,52px)]',
                    )}
                >
                    {t.rich('closing.heading', INVITATION_RICH)}
                </h2>
                <p className="mt-3.5">{t('closing.text')}</p>
                <div className="mt-8 flex flex-wrap justify-center gap-3.5">
                    <SiteButton
                        arrow
                        spark
                        className={BUTTON}
                        href={routes.events.new({ product: 'INVITATION' })}
                        size="product"
                        variant="primary"
                        {...landingClickAttributes({ event: 'create', placement: 'final_cta' })}
                    >
                        {t('closing.try')}
                    </SiteButton>
                    {hasDesigns && (
                        <SiteButton
                            arrow
                            className={BUTTON}
                            href={`#${SITE_SECTION.showcase}`}
                            size="product"
                            variant="secondary"
                            {...landingClickAttributes({ event: 'nav', placement: 'final_cta', target: SITE_SECTION.showcase })}
                        >
                            <SecondarySpark />
                            {t('closing.designs')}
                        </SiteButton>
                    )}
                </div>
            </div>
        </section>
    );
}
