'use client';

import { useTranslations } from 'next-intl';

import { QuickActionTile } from '@/components/feed/quickActions/QuickActionTile';
import { GuestCodeSheet } from '@/components/liteHome/GuestCodeSheet';
import { LiteActionIcon } from '@/components/liteHome/LiteActionIcon';
import type { LiteHomeState } from '@/hooks/useLiteHome';
import { useLiteQuickActions } from '@/hooks/useLiteQuickActions';

// The host's quick actions on a lite event's home, drawn like the feed's. Desktop only: on phones the bar carries
// the guest code and ☰ the rest, as on a full event.
export function LiteQuickActions({ home }: { home: LiteHomeState }) {
    const t = useTranslations('LiteHome');
    const { qrOpen, closeQr, copied, handlers } = useLiteQuickActions(home);

    return (
        <section aria-label={t('actionsTitle')} className="mt-5 hidden md:block">
            {/* Actions: at most four, spread evenly like the feed's */}
            <ul className="flex justify-evenly px-2">
                {home.actions.map((action) => {
                    const done = action === 'share' && copied;
                    return (
                        <li key={action} className="shrink-0">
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
