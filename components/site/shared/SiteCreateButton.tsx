'use client';

import { useTranslations } from 'next-intl';

import { SiteButton } from '@/components/site/shared/SiteButton';
import { useAuth } from '@/hooks/useAuth';
import { landingClickAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';

// The header's create button. Admins never get one; the wizard sends them to their console.
export function SiteCreateButton({ className }: { className?: string }) {
    const t = useTranslations('SiteShared');
    const { user } = useAuth();
    if (user?.role === 'ADMIN') return null;

    return (
        <SiteButton
            spark
            className={className}
            href={routes.events.new()}
            size="nav"
            variant="primary"
            {...landingClickAttributes({ event: 'create', placement: 'header' })}
        >
            {t('getStarted')}
        </SiteButton>
    );
}
