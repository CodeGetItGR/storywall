'use client';

import { useTranslations } from 'next-intl';

import { QuickActionTile } from '@/components/feed/quickActions/QuickActionTile';
import { GuestCodeSheet } from '@/components/liteHome/GuestCodeSheet';
import { LiteActionIcon } from '@/components/liteHome/LiteActionIcon';
import { LiteActionRow } from '@/components/liteHome/LiteActionRow';
import type { LiteHomeState, LiteQuickActionKey } from '@/hooks/useLiteHome';
import { useLiteQuickActions } from '@/hooks/useLiteQuickActions';
import { cn } from '@/lib/utils';

// The host's quick actions on a lite event's home. Desktop draws them all as the feed's tiles. On phones the bar
// carries the guest code and the upgrade, so only what has no slot there shows, as full-width rows: Download all, and
// Share link on the Bundle.
export function LiteQuickActions({ home }: { home: LiteHomeState }) {
    const t = useTranslations('LiteHome');
    const { qrOpen, closeQr, copied, handlers } = useLiteQuickActions(home);
    const labelOf = (action: LiteQuickActionKey) => (action === 'share' && copied ? t('shareCopied') : t(`actions.${action}`));
    const iconOf = (action: LiteQuickActionKey) => <LiteActionIcon action={action} done={action === 'share' && copied} />;

    return (
        <section aria-label={t('actionsTitle')} className={cn('mt-5', home.phoneActions.length === 0 && 'hidden md:block')}>
            {/* Phone: what the bar has no slot for, one row each */}
            {home.phoneActions.length > 0 && (
                <ul data-testid="lite-actions-phone" className="flex flex-col gap-2 px-2 md:hidden">
                    {home.phoneActions.map((action) => (
                        <li key={action}>
                            <LiteActionRow icon={iconOf(action)} label={labelOf(action)} onClick={handlers[action]} />
                        </li>
                    ))}
                </ul>
            )}

            {/* Desktop: at most four tiles, spread evenly like the feed's */}
            <ul data-testid="lite-actions-desktop" className="hidden justify-evenly px-2 md:flex">
                {home.actions.map((action) => (
                    <li key={action} className="shrink-0">
                        <QuickActionTile
                            icon={iconOf(action)}
                            label={labelOf(action)}
                            href={action === 'upgrade' ? (home.upgradeHref ?? null) : null}
                            onClick={handlers[action]}
                        />
                    </li>
                ))}
            </ul>

            {/* Guest code */}
            {home.guestLink && <GuestCodeSheet open={qrOpen} eventId={home.event.id} guestLink={home.guestLink} onCloseAction={closeQr} />}
        </section>
    );
}
