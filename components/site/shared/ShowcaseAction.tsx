import { useLocale, useTranslations } from 'next-intl';
import { useId } from 'react';

import { SiteButton } from '@/components/site/shared/SiteButton';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { landingClickAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import type { SitePrice } from '@/lib/site/prices';
import { cn } from '@/lib/utils';

type ShowcaseActionProps = {
    // null: not known, so no price line. undefined: this design can't be tried, so only the empty place stays.
    price: SitePrice | null | undefined;
    theme: InvitationThemeCardDto;
};

// Opens the design on screen in the editor. The height never changes, so nothing moves from one design to the next.
export function ShowcaseAction({ price, theme }: ShowcaseActionProps) {
    const t = useTranslations('SiteShared.showcase');
    const locale = useLocale() as Locale;
    const id = useId();

    return (
        <div className="mt-3.5 flex h-12 w-full items-center justify-center gap-2 min-[601px]:mt-5 min-[601px]:gap-3">
            {price !== undefined && (
                <>
                    <SiteButton
                        arrow
                        spark
                        aria-describedby={price ? `${id}-design ${id}-price` : `${id}-design`}
                        className="px-3.5 text-[13px] min-[390px]:px-5 min-[390px]:text-[14px] min-[901px]:h-12 min-[901px]:px-6 min-[901px]:text-[15px]"
                        href={routes.tryDesign(theme.slug, locale)}
                        rel="nofollow"
                        size="home"
                        variant="primary"
                        {...landingClickAttributes({ event: 'create', placement: 'themes' })}
                    >
                        {t('tryFree')}
                    </SiteButton>
                    <span hidden id={`${id}-design`}>
                        {t('designLabel', { name: theme.name })}
                    </span>
                    {/* Price */}
                    {price && (
                        <p className={cn(SITE_SERIF, 'text-[17px] leading-none whitespace-nowrap min-[601px]:text-[20px]')} id={`${id}-price`}>
                            {price.from ? t('from', { price: price.label }) : price.label}
                        </p>
                    )}
                </>
            )}
        </div>
    );
}
