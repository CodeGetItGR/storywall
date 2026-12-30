'use client';

import { useTranslations } from 'next-intl';

import { LandingProfileBadge } from '@/components/landing/LandingProfileBadge';
import { useLandingSignedIn } from '@/hooks/useLandingSignedIn';
import { landingClickAttributes, type LandingPlacement } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';

type SiteAccountLinkProps = { className?: string; onClick?: () => void; placement: LandingPlacement };

// Log in, or the account of a visitor who already has.
export function SiteAccountLink({ className, onClick, placement }: SiteAccountLinkProps) {
    const t = useTranslations('SiteShared');
    const isSignedIn = useLandingSignedIn();
    if (isSignedIn) return <LandingProfileBadge />;

    return (
        <a className={className} href={routes.login} onClick={onClick} {...landingClickAttributes({ event: 'login', placement })}>
            {t('login')}
        </a>
    );
}
