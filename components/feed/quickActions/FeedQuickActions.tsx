'use client';

import { useTranslations } from 'next-intl';

import { FeedActionIcon } from '@/components/feed/quickActions/FeedActionIcon';
import { QuickActionTile } from '@/components/feed/quickActions/QuickActionTile';
import { VendorToolIcon } from '@/components/vendors/VendorToolIcon';
import { type FeedQuickAction, useFeedQuickActions } from '@/hooks/useFeedQuickActions';
import { useScrollEdges } from '@/hooks/useScrollEdges';
import { useVendorQuickActions } from '@/hooks/useVendorQuickActions';
import { handleAnnouncementLinkClick } from '@/lib/announcementComposer';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { edgeFadeMask } from '@/lib/feedQuickActions';
import { cn } from '@/lib/utils';

type FeedQuickActionsProps = {
    event: EventDetailResponseDto;
    isHost: boolean;
    // KAN-320: the phone bar does what the tiles do, so phones leave them out; a vendor's own tools stay.
    phoneHidden?: boolean;
};

// The feed's quick actions, under the composer. A vendor gets their own tools first, in the same row.
export function FeedQuickActions({ event, isHost, phoneHidden = false }: FeedQuickActionsProps) {
    const t = useTranslations('Vendors');
    const tFeed = useTranslations('FeedQuickActions');
    const actions = useFeedQuickActions(event);
    const vendorActions = useVendorQuickActions(event.id, isHost);
    const { track, before, after } = useScrollEdges<HTMLUListElement>();
    const mask = edgeFadeMask({ before, after });

    if (vendorActions.length === 0) {
        if (actions.length === 0) return null;
        return (
            // At most five, so they always fit one row: spread evenly whatever the count.
            <ul className={cn('on-page mt-3 flex justify-evenly px-2', { 'hidden md:flex': phoneHidden })}>
                {actions.map((action) => (
                    <FeedActionItem key={action.key} action={action} />
                ))}
            </ul>
        );
    }

    return (
        // A vendor's row is longer than a phone screen: it scrolls sideways, and an edge with more tiles past it fades out.
        <ul
            ref={track}
            className="on-page mt-3 no-scrollbar flex items-start gap-1 overflow-x-auto px-2"
            style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
        >
            {/* Vendor tools: the feed's tile says just RSVP */}
            {vendorActions.map((action) => (
                <li key={action.key} className="shrink-0">
                    <QuickActionTile
                        icon={<VendorToolIcon tool={action.key} />}
                        label={action.key === 'rsvpReport' ? tFeed('rsvpReport') : t(`quickActions.${action.key}`)}
                        href={action.href}
                        // On the feed, Announcement opens the composer in place.
                        onLinkClick={action.key === 'announcement' ? handleAnnouncementLinkClick : undefined}
                    />
                </li>
            ))}

            {/* Divider */}
            {actions.length > 0 && <li aria-hidden="true" className={cn('mx-1.5 mt-3 h-10 w-px shrink-0 bg-border', { 'hidden md:block': phoneHidden })} />}

            {/* Quick actions */}
            {actions.map((action) => (
                <FeedActionItem key={action.key} action={action} phoneHidden={phoneHidden} />
            ))}
        </ul>
    );
}

function FeedActionItem({ action, phoneHidden = false }: { action: FeedQuickAction; phoneHidden?: boolean }) {
    return (
        <li className={cn('shrink-0', { 'hidden md:block': phoneHidden })}>
            <QuickActionTile
                icon={<FeedActionIcon action={action.key} done={action.done} />}
                label={action.label}
                href={action.href}
                onClick={action.onClick}
            />
        </li>
    );
}
