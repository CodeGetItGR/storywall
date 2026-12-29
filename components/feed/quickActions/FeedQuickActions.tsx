'use client';

import { useTranslations } from 'next-intl';

import { FeedActionIcon } from '@/components/feed/quickActions/FeedActionIcon';
import { QuickActionButton } from '@/components/feed/quickActions/QuickActionButton';
import { VendorToolIcon } from '@/components/vendors/VendorToolIcon';
import type { FeedQuickAction } from '@/hooks/useFeedQuickActions';
import { useScrollEdges } from '@/hooks/useScrollEdges';
import { handleAnnouncementLinkClick } from '@/lib/announcementComposer';
import { edgeFadeMask } from '@/lib/feedQuickActions';
import { cn } from '@/lib/utils';
import type { VendorQuickAction } from '@/lib/vendors';

type FeedQuickActionsProps = {
    // A vendor's own tools, first in the row; empty for everyone else.
    tools: VendorQuickAction[];
    actions: FeedQuickAction[];
    // Alone in the bar they spread over it; beside the countdown they sit at its right end.
    spread: boolean;
};

// The feed's quick actions. A row longer than its room scrolls sideways, and an edge with more icons past it fades out.
export function FeedQuickActions({ tools, actions, spread }: FeedQuickActionsProps) {
    const t = useTranslations('Vendors');
    const tFeed = useTranslations('FeedQuickActions');
    const { track, before, after } = useScrollEdges<HTMLUListElement>();
    const mask = edgeFadeMask({ before, after });

    return (
        <ul
            ref={track}
            // Auto margins, not justify-*: a row that overflows still scrolls from its first icon.
            className={cn(
                'no-scrollbar flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto pr-3.5 sm:gap-2',
                spread ? '*:mx-auto' : '[&>li:first-child]:ml-auto',
            )}
            style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
        >
            {/* Vendor tools: the feed's tile says just RSVP */}
            {tools.map((tool) => (
                <li key={tool.key} className="shrink-0">
                    <QuickActionButton
                        icon={<VendorToolIcon tool={tool.key} size="bar" />}
                        label={tool.key === 'rsvpReport' ? tFeed('rsvpReport') : t(`quickActions.${tool.key}`)}
                        href={tool.href}
                        // On the feed, Announcement opens the composer in place.
                        onLinkClick={tool.key === 'announcement' ? handleAnnouncementLinkClick : undefined}
                    />
                </li>
            ))}

            {/* Divider */}
            {tools.length > 0 && actions.length > 0 && <li aria-hidden="true" className="h-8 w-px shrink-0 bg-border" />}

            {/* Quick actions */}
            {actions.map((action) => (
                <li key={action.key} className="shrink-0">
                    <QuickActionButton
                        icon={<FeedActionIcon action={action.key} done={action.done} />}
                        label={action.label}
                        href={action.href}
                        onClick={action.onClick}
                    />
                </li>
            ))}
        </ul>
    );
}
