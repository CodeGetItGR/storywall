'use client';

import { useTranslations } from 'next-intl';

import { AppLink } from '@/components/ui/AppLink';
import Avatar from '@/components/ui/avatar';
import { useAuth } from '@/hooks/useAuth';
import { getInitials } from '@/lib/format';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

export function LandingProfileBadge({ className, onClick }: { className?: string; onClick?: () => void }) {
    const t = useTranslations('AccountDrawer');
    const tHero = useTranslations('LandingPage.hero');
    const { user } = useAuth();
    const accountName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.firstName || t('fallbackName');

    return (
        <AppLink
            href={routes.home}
            aria-label={tHero('accountHomeLabel')}
            className={cn(
                'inline-flex items-center gap-2 text-xs font-bold whitespace-nowrap text-[#151313] transition-opacity hover:opacity-60',
                className,
            )}
            onClick={onClick}
        >
            <Avatar src={user?.profilePictureUrl} initials={getInitials(accountName)} size="sm" alt={accountName} />
            <span>{accountName}</span>
        </AppLink>
    );
}
