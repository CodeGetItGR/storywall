'use client';

import { useTranslations } from 'next-intl';

import { QuickActionTile } from '@/components/feed/quickActions/QuickActionTile';
import { GuestCodeSheet } from '@/components/liteHome/GuestCodeSheet';
import { LiteActionIcon } from '@/components/liteHome/LiteActionIcon';
import type { LiteHomeState } from '@/hooks/useLiteHome';
import { useLiteQuickActions } from '@/hooks/useLiteQuickActions';
import { cn } from '@/lib/utils';

// The host's quick actions on a lite event's home, drawn like the feed's. On phones the bar carries the guest code and
// the upgrade, so only what has no slot there shows: Download all, and Share link on the Bundle.
export function LiteQuickActions({ home }: { home: LiteHomeState }) {
    const t = useTranslations('LiteHome');
    const { qrOpen, closeQr, copied, handlers } = useLiteQuickActions(home);

    return (
        <section aria-label={t('actionsTitle')} className={cn('mt-5', home.phoneActions.length === 0 && 'hidden md:block')}>
            {/* Actions: at most four, spread evenly like the feed's */}
            <ul className="flex justify-evenly px-2">
                {home.actions.map((action) => {
                    const done = action === 'share' && copied;
                    return (
                        <li key={action} className={cn('shrink-0', !home.phoneActions.includes(action) && 'hidden md:block')}>
                            <QuickActionTile
                                icon={<LiteActionIcon action={action} done={done} />}
                                label={done ? t('shareCopied') : t(`actions.${action}`)}
                                href={action === 'upgrade' ? (home.upgradeHref ?? null) : null}
                                onClick={handlers[action]}
                            />
                        </li>
                    );
                })}
            </ul>

            {/* Guest code */}
            {home.guestLink && <GuestCodeSheet open={qrOpen} eventId={home.event.id} guestLink={home.guestLink} onCloseAction={closeQr} />}
        </section>
    );
}
