'use client';

import { useTranslations } from 'next-intl';

import { useAppCompany } from '@/hooks/useAppConfig';

// © and who runs the site. A detail the server does not have is left out, with its dot.
export function SiteFooterCompany() {
    const t = useTranslations('SiteShared.footer');
    const company = useAppCompany();
    const parts = [
        t('copyright'),
        company?.name,
        company?.vatNumber && t('vatNumber', { number: company.vatNumber }),
        company?.gemiNumber && t('gemiNumber', { number: company.gemiNumber }),
    ];

    return <span>{parts.filter(Boolean).join(' · ')}</span>;
}
