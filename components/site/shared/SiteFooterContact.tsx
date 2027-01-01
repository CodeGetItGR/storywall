'use client';

import { useTranslations } from 'next-intl';

import { SITE_FOCUS } from '@/components/site/shared/siteStyles';
import { useSiteSettings } from '@/hooks/useSiteSettings';
import type { SiteSettings } from '@/lib/site/settings';
import { cn } from '@/lib/utils';

// The support address, from the server's settings. Nothing at all while it is not set.
export function SiteFooterContact({ settings }: { settings: SiteSettings | null }) {
    const t = useTranslations('SiteShared.footer');
    const email = useSiteSettings(settings)?.company?.supportEmail;
    if (!email) return null;

    return (
        <p className="mt-4 leading-[1.7] text-[#555]">
            <b className="font-bold text-[#141414]">{t('contact')}</b>
            <br />
            <a className={cn('break-words hover:text-[#f26c6e]', SITE_FOCUS)} href={`mailto:${email}`}>
                {email}
            </a>
        </p>
    );
}
