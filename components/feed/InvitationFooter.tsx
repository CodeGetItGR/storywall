import { useTranslations } from 'next-intl';

import { Logo } from '@/components/common/Logo';
import { AppLink } from '@/components/ui/AppLink';
import { routes } from '@/lib/routes';

// The small line an invitation ends with, part of its last section and in that section's text colour (FeedTopFrame).
export function InvitationFooter() {
    const t = useTranslations('FeedLayout');

    return (
        <footer className="flex justify-center px-4">
            <AppLink href={routes.landing} className="flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-[13.2px]">
                {t('madeWith')}
                <Logo className="gap-1" iconClassName="h-[17.6px] w-auto" wordmarkClassName="h-[15.4px] w-auto" wordmarkVariant="text" />
            </AppLink>
        </footer>
    );
}
