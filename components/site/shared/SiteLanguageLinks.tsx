'use client';

import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Fragment } from 'react';

import { SiteAnchor } from '@/components/site/shared/SiteAnchor';
import { SITE_FOCUS, SITE_TAP } from '@/components/site/shared/siteStyles';
import { useSiteLanguageLinks } from '@/hooks/useSiteLanguageLinks';
import { locales } from '@/i18n/config';
import { publicTwinPath } from '@/i18n/publicLocale';
import { cn } from '@/lib/utils';

// EN | EL: the page's language, and a link to its twin in the other one.
export function SiteLanguageLinks({ className }: { className?: string }) {
    const t = useTranslations('LanguageSwitcher');
    const locale = useLocale();
    const pathname = usePathname();
    const { handleClick, isPending } = useSiteLanguageLinks();

    return (
        <span aria-busy={isPending} aria-label={t('label')} className={cn('text-[#999]', className)} role="group">
            {locales.map((candidate, index) => (
                <Fragment key={candidate}>
                    {index > 0 && ' | '}
                    {candidate === locale ? (
                        <b className="font-semibold text-[#141414]">{t(`languages.${candidate}`)}</b>
                    ) : (
                        <SiteAnchor
                            className={cn('relative hover:text-[#f26c6e]', SITE_FOCUS, SITE_TAP)}
                            data-locale={candidate}
                            href={publicTwinPath(pathname, candidate) ?? '/'}
                            hrefLang={candidate}
                            onClick={handleClick}
                        >
                            {t(`languages.${candidate}`)}
                        </SiteAnchor>
                    )}
                </Fragment>
            ))}
        </span>
    );
}
