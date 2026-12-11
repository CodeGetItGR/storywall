'use client';

import { House, Menu as MenuIcon } from 'lucide-react';

import { BAR_RAISED, BAR_RAISED_SLOT, BAR_ROUND, BAR_WRAPPER, barNavClass } from '@/components/feed/phase/barStyles';
import { FeedSectionsSheet } from '@/components/feed/phase/FeedSectionsSheet';
import { AppLink } from '@/components/ui/AppLink';
import Avatar from '@/components/ui/avatar';
import { useBusinessPageBar } from '@/hooks/useBusinessPageBar';
import type { EventTypeConvention } from '@/lib/api/types';
import { cn } from '@/lib/utils';

// The sheet lists no invitation sections here, only the page's own, as links.
const noSection = () => undefined;

type BusinessPageBarProps = { homeHref: string; eventType: EventTypeConvention; hidden: boolean };

// KAN-320: the business page's phone bar: ☰ · a big round Home in the middle, back to the open event's feed · the account.
export function BusinessPageBar({ homeHref, eventType, hidden }: BusinessPageBarProps) {
    const { labels, account, sheet } = useBusinessPageBar();

    return (
        <>
            <div className={BAR_WRAPPER}>
                <nav aria-label={labels.bar} aria-hidden={hidden} data-testid="business-page-bar" className={barNavClass(hidden)}>
                    {/* Sections: an empty spot while the page has none, so Home stays in the middle */}
                    {sheet.available ? (
                        <button type="button" onClick={sheet.openSheet} aria-label={labels.menu} className={cn(BAR_ROUND, 'text-ink')}>
                            <MenuIcon className="size-5" aria-hidden="true" />
                        </button>
                    ) : (
                        <span aria-hidden="true" className="size-11 shrink-0" />
                    )}

                    {/* Home: the bar's big round middle button */}
                    <span className={BAR_RAISED_SLOT}>
                        <AppLink href={homeHref} aria-label={labels.home} className={BAR_RAISED}>
                            <House className="size-6.5" strokeWidth={2.25} aria-hidden="true" />
                        </AppLink>
                    </span>

                    {/* Account */}
                    <button
                        type="button"
                        onClick={account.openAccount}
                        aria-label={labels.account}
                        aria-haspopup="dialog"
                        aria-expanded={account.open}
                        className="flex size-11 shrink-0 items-center justify-center rounded-full focus-ring"
                    >
                        <Avatar src={account.avatarUrl} initials={account.initials} size="md" alt={labels.account} />
                    </button>
                </nav>
            </div>

            {/* ☰ sheet: the page's sections */}
            <FeedSectionsSheet
                open={sheet.open}
                onClose={sheet.closeSheet}
                sections={[]}
                eventType={eventType}
                onSelect={noSection}
                links={sheet.links}
                tools={[]}
                toolsLabel=""
            />
        </>
    );
}
