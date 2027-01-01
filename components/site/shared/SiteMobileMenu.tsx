'use client';

import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { SiteAccountLink } from '@/components/site/shared/SiteAccountLink';
import { SiteAnchor } from '@/components/site/shared/SiteAnchor';
import { SiteLanguageLinks } from '@/components/site/shared/SiteLanguageLinks';
import { SiteProductIcon } from '@/components/site/shared/SiteProductIcon';
import { SITE_FOCUS } from '@/components/site/shared/siteStyles';
import { useSiteMobileMenu } from '@/hooks/useSiteMobileMenu';
import { landingClickAttributes } from '@/lib/landingTracking';
import type { SiteLink } from '@/lib/site/links';
import { cn } from '@/lib/utils';

const ROW = cn('border-b border-[#f1ece6] py-3.25', SITE_FOCUS);
const BURGER_LINE = 'block h-0.5 w-5.5 rounded-xs bg-[#141414]';

// The phone's menu and its button. Products opens the list of product pages; a page that is not live is left out.
export function SiteMobileMenu({ links, products }: { links: SiteLink[]; products: SiteLink[] }) {
    const t = useTranslations('SiteShared');
    const { isOpen, menuRef, toggleRef, close, toggle, showsProducts, toggleProducts } = useSiteMobileMenu();
    const liveProducts = products.flatMap(({ key, href }) => (href ? [{ key, href }] : []));

    return (
        <>
            {/* Menu button */}
            <button
                aria-controls="landing-mobile-menu"
                aria-expanded={isOpen}
                aria-label={t('menuButton')}
                className={cn('flex size-10 shrink-0 flex-col items-center justify-center gap-1.25 rounded-[10px] min-[901px]:hidden', SITE_FOCUS)}
                onClick={toggle}
                ref={toggleRef}
                type="button"
            >
                <span className={BURGER_LINE} />
                <span className={BURGER_LINE} />
                <span className={BURGER_LINE} />
            </button>

            {/* Menu. The phone create button hides while this id has the class `flex` (CreateEventFab). */}
            <nav
                aria-label={t('menuLabel')}
                className={cn(
                    isOpen ? 'flex' : 'hidden',
                    'absolute inset-x-0 top-full max-h-[calc(100dvh-64px-var(--site-notice-h,0px))] flex-col overflow-y-auto bg-white px-5 pt-2 pb-5 text-[17px] shadow-[0_18px_30px_rgba(0,0,0,.08)] min-[901px]:hidden',
                )}
                id="landing-mobile-menu"
                ref={menuRef}
            >
                {/* Products */}
                <button
                    aria-expanded={showsProducts}
                    className={cn(ROW, 'flex w-full items-center justify-between text-left')}
                    onClick={toggleProducts}
                    type="button"
                >
                    {t('links.products')}
                    <ChevronDown
                        aria-hidden="true"
                        className={cn('size-5 shrink-0 text-[#e8615f] transition-transform duration-250', showsProducts && 'rotate-180')}
                    />
                </button>
                <div className={cn(showsProducts ? 'flex' : 'hidden', 'flex-col border-b border-[#f1ece6] pt-1.5 pb-2 pl-1')}>
                    {liveProducts.map(({ key, href }) => (
                        <SiteAnchor
                            className={cn('flex min-h-11 items-center gap-3 py-1.5 text-[15.5px] text-[#333]', SITE_FOCUS)}
                            href={href}
                            key={key}
                            onClick={close}
                            {...landingClickAttributes({ event: 'nav', placement: 'mobile_menu', target: key })}
                        >
                            <SiteProductIcon product={key} />
                            {t(`products.${key}`)}
                        </SiteAnchor>
                    ))}
                </div>

                {/* Sections */}
                {links
                    .filter(({ key }) => key !== 'products')
                    .map(({ key, href }) => (
                        <SiteAnchor
                            className={ROW}
                            href={href ?? undefined}
                            key={key}
                            onClick={close}
                            {...landingClickAttributes({ event: 'nav', placement: 'mobile_menu', target: key })}
                        >
                            {t(`links.${key}`)}
                        </SiteAnchor>
                    ))}

                {/* Account and language */}
                <SiteAccountLink accountClassName={ROW} className={cn(ROW, 'font-bold')} onClick={close} placement="mobile_menu" />
                <SiteLanguageLinks className="pt-3.5 text-[14px]" />
            </nav>
        </>
    );
}
