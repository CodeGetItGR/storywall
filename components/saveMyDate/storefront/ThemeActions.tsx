import { useLocale, useTranslations } from 'next-intl';

import { PRIMARY_BUTTON, SECONDARY_BUTTON } from '@/components/saveMyDate/storefront/storefrontStyles';
import type { Locale } from '@/i18n/config';
import type { EventTypeConvention } from '@/lib/api/types';
import type { InvitationThemePage } from '@/lib/invitation/themeCatalogue';
import { routes } from '@/lib/routes';
import { canTryDesign } from '@/lib/site/tryDesign';
import { cn } from '@/lib/utils';

type ThemeActionsProps = { theme: Pick<InvitationThemePage, 'eventType' | 'slug'> };

// The theme's live demo and the editor starting from it. Pinned to the bottom of the screen on phones,
// in the page from desktop up.
export function ThemeActions({ theme: { eventType, slug } }: ThemeActionsProps) {
    const t = useTranslations('SaveMyDateStorefront.theme');
    const locale = useLocale() as Locale;
    const canTry = canTryDesign(eventType as EventTypeConvention, null);

    return (
        <div
            className={cn(
                'fixed inset-x-0 bottom-0 z-20 grid gap-2 border-t border-[#151313]/10 bg-white/95 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-sm min-[761px]:static min-[761px]:z-auto min-[761px]:flex min-[761px]:border-0 min-[761px]:bg-transparent min-[761px]:p-0 min-[761px]:backdrop-blur-none',
                canTry && 'grid-cols-2',
            )}
        >
            <a className={cn(SECONDARY_BUTTON, 'min-h-12 max-[760px]:px-3 max-[760px]:text-sm')} href={routes.saveMyDateDemo(slug)}>
                {t('liveDemo')}
            </a>
            {canTry && (
                <a
                    className={cn(PRIMARY_BUTTON, 'min-h-12 max-[760px]:px-3 max-[760px]:text-sm')}
                    href={routes.tryDesign(slug, locale)}
                    rel="nofollow"
                >
                    {t('tryFree')}
                </a>
            )}
        </div>
    );
}
