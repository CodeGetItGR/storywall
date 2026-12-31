import { useLocale, useTranslations } from 'next-intl';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { SiteAnchor } from '@/components/site/shared/SiteAnchor';
import { SITE_FOCUS } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { getPublicLandingPath } from '@/i18n/publicLocale';
import type { SitePageKey } from '@/lib/site/links';
import { cn } from '@/lib/utils';

// To the top on the home page, to the home page from every other one.
export function SiteLogo({ page, placement }: { page: SitePageKey; placement: 'footer' | 'header' }) {
    const t = useTranslations('SiteShared');
    const locale = useLocale() as Locale;
    const isHeader = placement === 'header';

    return (
        <SiteAnchor
            aria-label={t('homeLabel')}
            className={cn('block w-fit shrink-0', isHeader && 'mr-auto min-[901px]:mr-0', SITE_FOCUS)}
            href={page === 'home' ? '#top' : getPublicLandingPath(locale)}
        >
            <ProtectedImage
                unoptimized
                alt="StoryWall"
                className={cn('w-auto', isHeader ? 'h-6.5 min-[901px]:h-7.5' : 'h-6.5')}
                height={112}
                loading={isHeader ? undefined : 'lazy'}
                priority={isHeader}
                src="/site/shared/storywall.webp"
                width={540}
            />
        </SiteAnchor>
    );
}
