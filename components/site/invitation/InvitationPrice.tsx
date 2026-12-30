import { INVITATION_RICH, type InvitationText } from '@/components/site/invitation/richText';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteButton } from '@/components/site/shared/SiteButton';
import { SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import { landingClickAttributes, landingSectionAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import { INVITATION_SECTION } from '@/lib/site/invitationPage';
import { PRICE_SHINE } from '@/lib/site/motion/invitation';
import type { SitePrice } from '@/lib/site/prices';
import { cn } from '@/lib/utils';

const ROW = 'flex items-center gap-3 border-t border-[rgba(160,80,60,.14)] py-2.75 text-[17px] leading-[1.3] font-semibold first:border-t-0';
const MARK = 'grid size-6.5 shrink-0 place-items-center rounded-full bg-[#4cc2b7] leading-none font-bold text-white';

// What the invitation costs and what it holds. Without a price from the server, the box shows the rest.
export function InvitationPrice({ price, t }: { price: SitePrice | null; t: InvitationText }) {
    return (
        <section
            {...landingSectionAttributes('pricing')}
            className={cn(SITE_WRAP, 'pt-16 pb-2.5 text-center min-[901px]:pt-22.5')}
            id={INVITATION_SECTION.price}
        >
            {/* Heading */}
            <p className="mb-4 text-[12px] leading-none font-bold tracking-[.16em] text-[#e8615f] uppercase">{t('price.eyebrow')}</p>
            <h2
                className={cn(
                    SITE_SERIF,
                    'mx-auto max-w-225 text-[34px] leading-[1.08] font-normal tracking-[-.015em] min-[901px]:text-[clamp(34px,4vw,52px)]',
                )}
            >
                {t.rich('price.heading', INVITATION_RICH)}
            </h2>
            <p className="mt-3.5">{t('price.intro')}</p>
            {/* Box */}
            <div className="mx-auto mt-10 grid max-w-215 items-center gap-6 rounded-[26px] bg-[linear-gradient(150deg,#fff1d4_0%,#fdf1e2_50%,#fbe4e4_100%)] px-5.5 py-6.5 shadow-[0_34px_60px_-40px_rgba(160,60,50,.45)] min-[901px]:grid-cols-[5fr_6fr] min-[901px]:gap-10 min-[901px]:rounded-[32px] min-[901px]:px-10 min-[901px]:py-9">
                <div>
                    <h3 className={cn(SITE_SERIF, 'mb-1 text-[30px] leading-[1.15] font-normal')}>{t('price.name')}</h3>
                    {price && (
                        <p className={cn(SITE_SERIF, 'mt-3 text-[20px] leading-none text-[#555]')}>
                            {price.from && `${t('price.from')} `}
                            <span className="ml-1 text-[48px] text-[#141414] min-[901px]:text-[60px]">{price.label}</span>
                        </p>
                    )}
                    <SiteButton
                        arrow
                        spark
                        className="mt-6 h-13 overflow-hidden px-6.5 text-[14.5px] shadow-[0_12px_24px_-12px_rgba(242,108,110,.9)] transition-[translate,scale,box-shadow] hover:translate-y-0 hover:shadow-[0_16px_30px_-12px_rgba(242,108,110,.95)] motion-safe:hover:-translate-y-0.5 motion-safe:hover:scale-[1.03] motion-safe:[&>span:not(.absolute)]:transition-transform motion-safe:hover:[&>span:not(.absolute)]:translate-x-1 min-[901px]:h-13 min-[901px]:px-6.5 min-[901px]:text-[14.5px] [&>svg]:size-4.5"
                        href={routes.events.new({ product: 'INVITATION' })}
                        size="product"
                        variant="primary"
                        {...landingClickAttributes({ event: 'plan', plan: 'INVITATION' })}
                    >
                        {t('price.try')}
                        <Loop
                            aria-hidden="true"
                            as="span"
                            className="pointer-events-none absolute inset-y-0 left-0 w-2/5 bg-[linear-gradient(105deg,transparent,rgba(255,255,255,.55),transparent)]"
                            move={PRICE_SHINE}
                        />
                    </SiteButton>
                </div>
                <ul className="text-left">
                    {(t.raw('price.items') as string[]).map((item) => (
                        <li className={ROW} key={item}>
                            <span aria-hidden="true" className={cn(MARK, 'text-[13px]')}>
                                ✓
                            </span>
                            {item}
                        </li>
                    ))}
                    <li className={ROW}>
                        <span aria-hidden="true" className={cn(MARK, 'text-[18px]')}>
                            +
                        </span>
                        <span>{t.rich('price.more', INVITATION_RICH)}</span>
                    </li>
                </ul>
            </div>
        </section>
    );
}
