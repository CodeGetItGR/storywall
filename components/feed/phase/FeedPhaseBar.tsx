'use client';

import { Menu } from '@base-ui/react/menu';
import { CalendarPlus, Images, Menu as MenuIcon, Pencil, Plus, Share2 } from 'lucide-react';
import Image from 'next/image';
import { Fragment } from 'react';

import { ComposerMenuPopup } from '@/components/layout/mobile-tab-bar/ComposerMenuPopup';
import { AppLink } from '@/components/ui/AppLink';
import Avatar from '@/components/ui/avatar';
import { useFeedPhaseBar } from '@/hooks/useFeedPhaseBar';
import type { MobileTabBarItems } from '@/hooks/useMobileTabBarItems';
import type { FeedBar, FeedBarMiddle } from '@/lib/feedBar';
import type { FeedNextStep } from '@/lib/feedPhase';
import { cn } from '@/lib/utils';

import { BAR_RAISED, BAR_RAISED_SLOT, BAR_ROUND as ROUND, BAR_WRAPPER, barNavClass } from './barStyles';
import { FeedSectionsSheet } from './FeedSectionsSheet';

type FeedPhaseBarProps = {
    bar: FeedBar;
    items: MobileTabBarItems;
    // The tab bar's own hiding (while typing, the invitation): the bar follows it.
    hidden: boolean;
    canCompose: boolean;
};

// Each next step's icon: a picture from public/icons, or a line icon.
const STEP_ICONS: Record<FeedNextStep, string | typeof CalendarPlus> = {
    rsvp: '/icons/rsvp.png',
    calendar: CalendarPlus,
    photo: '/icons/camera.svg',
    wish: '/icons/wishbook.svg',
    share: Share2,
};

// KAN-320 / KAN-344: the phone bar in the tab bar's place: Home · the viewer's next step · the middle button · ☰ · the
// account. A slot with nothing in it is left out (lib/feedBarSlots).
export function FeedPhaseBar({ bar, items, hidden, canCompose }: FeedPhaseBarProps) {
    const { labels, mainLabel, account, sheet, goHome, slots } = useFeedPhaseBar(bar, items, canCompose);
    const { main } = bar;

    const slot = {
        // Home
        home: (
            <AppLink href={items.home.href} onClick={goHome} className={ROUND}>
                <Image src="/icons/home.svg" alt={labels.home} width={24} height={24} className="size-6" unoptimized />
            </AppLink>
        ),
        // Next step
        step:
            main && mainLabel ? (
                main.href ? (
                    <AppLink href={main.href} aria-label={mainLabel} className={ROUND}>
                        <StepIcon step={main.step} label={mainLabel} />
                    </AppLink>
                ) : (
                    <button type="button" onClick={main.run ?? undefined} aria-label={mainLabel} className={ROUND}>
                        <StepIcon step={main.step} label={mainLabel} />
                    </button>
                )
            ) : null,
        // The big round middle button
        middle: <BarMiddle middle={bar.middle} labels={labels} />,
        // Sections
        menu: (
            <button type="button" onClick={sheet.openSheet} aria-label={labels.menu} className={cn(ROUND, 'text-ink')}>
                <MenuIcon className="size-5" aria-hidden="true" />
            </button>
        ),
        // Account
        account: (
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
        ),
    };

    return (
        <>
            {/* Bar */}
            <div className={BAR_WRAPPER}>
                <nav aria-label={labels.bar} aria-hidden={hidden} data-testid="feed-phase-bar" className={barNavClass(hidden)}>
                    {slots.map((name) => (
                        <Fragment key={name}>{slot[name]}</Fragment>
                    ))}
                </nav>
            </div>

            {/* ☰ sheet */}
            <FeedSectionsSheet
                open={sheet.open}
                onClose={sheet.closeSheet}
                sections={bar.sections}
                eventType={bar.eventType}
                onSelect={sheet.selectSection}
                links={sheet.links}
                tools={sheet.tools}
                toolsLabel={sheet.toolsLabel}
            />
        </>
    );
}

function StepIcon({ step, label }: { step: FeedNextStep; label: string }) {
    const Icon = STEP_ICONS[step];
    if (typeof Icon === 'string') return <Image src={Icon} alt={label} width={26} height={26} className="size-6.5" unoptimized />;
    return <Icon className="size-6 text-ink" aria-hidden="true" />;
}

type BarMiddleProps = { middle: FeedBarMiddle; labels: { compose: string; edit: string; socialFeed: string } };

// The middle slot: the + with its Post / Story / Song menu, the host's Edit pencil, or the way to Social Feed.
function BarMiddle({ middle, labels }: BarMiddleProps) {
    if (middle === null) return null;
    return (
        <span data-testid="bar-middle-slot" className={BAR_RAISED_SLOT}>
            {middle.kind === 'compose' ? (
                // Compose
                <Menu.Root>
                    <Menu.Trigger aria-label={labels.compose} className={cn('group', BAR_RAISED)}>
                        <Plus
                            className="size-7 transition-transform duration-200 ease-out group-data-popup-open:rotate-45"
                            strokeWidth={2.5}
                            aria-hidden="true"
                        />
                    </Menu.Trigger>
                    <ComposerMenuPopup align="center" />
                </Menu.Root>
            ) : (
                // Edit pencil or Social Feed
                <button type="button" onClick={middle.run} aria-label={middle.kind === 'edit' ? labels.edit : labels.socialFeed} className={BAR_RAISED}>
                    {middle.kind === 'edit' ? (
                        <Pencil className="size-6" strokeWidth={2.25} aria-hidden="true" />
                    ) : (
                        <Images className="size-6" strokeWidth={2.25} aria-hidden="true" />
                    )}
                </button>
            )}
        </span>
    );
}
