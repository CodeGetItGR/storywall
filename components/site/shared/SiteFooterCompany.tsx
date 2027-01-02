'use client';

import { useTranslations } from 'next-intl';

import { useSiteSettings } from '@/hooks/useSiteSettings';
import type { SiteSettings } from '@/lib/site/settings';

// © and who runs the site. A detail the server does not have is left out, with its dot.
export function SiteFooterCompany({ settings }: { settings: SiteSettings | null }) {
    const t = useTranslations('SiteShared.footer');
    const company = useSiteSettings(settings)?.company;
    const parts = [
        t('copyright'),
        company?.name,
        company?.vatNumber && t('vatNumber', { number: company.vatNumber }),
        company?.gemiNumber && t('gemiNumber', { number: company.gemiNumber }),
    ];

    return <span>{parts.filter(Boolean).join(' · ')}</span>;
}
