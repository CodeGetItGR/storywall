'use client';

import { Menu } from '@base-ui/react/menu';
import { CalendarPlus, Menu as MenuIcon, Plus, Share2 } from 'lucide-react';
import Image from 'next/image';

import { ComposerMenuPopup } from '@/components/layout/mobile-tab-bar/ComposerMenuPopup';
import { AppLink } from '@/components/ui/AppLink';
import Avatar from '@/components/ui/avatar';
import { useFeedPhaseBar } from '@/hooks/useFeedPhaseBar';
import type { MobileTabBarItems } from '@/hooks/useMobileTabBarItems';
import type { FeedBar } from '@/lib/feedBar';
import type { FeedNextStep } from '@/lib/feedPhase';
import { cn } from '@/lib/utils';

import { FeedSectionsSheet } from './FeedSectionsSheet';

type FeedPhaseBarProps = {
    bar: FeedBar;
    items: MobileTabBarItems;
    // The tab bar's own hiding (while typing, the invitation): the bar follows it.
    hidden: boolean;
    canCompose: boolean;
};

const ROUND = 'flex size-11 shrink-0 items-center justify-center rounded-full focus-ring transition-colors hover:bg-surface-muted';

// Each next step's icon: a picture from public/icons, or a line icon.
const STEP_ICONS: Record<FeedNextStep, string | typeof CalendarPlus> = {
    rsvp: '/icons/rsvp.png',
    calendar: CalendarPlus,
    photo: '/icons/camera.svg',
    wish: '/icons/wishbook.svg',
    share: Share2,
};

// KAN-320: the phone bar in the tab bar's place: Home · ☰ · + · the viewer's next step · the account.
export function FeedPhaseBar({ bar, items, hidden, canCompose }: FeedPhaseBarProps) {
    const { labels, mainLabel, account, sheet, goHome } = useFeedPhaseBar(bar, items);
    const { main } = bar;

    return (
        <>
            <div className="px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)]">
                <nav
                    aria-label={labels.bar}
                    aria-hidden={hidden}
                    data-testid="feed-phase-bar"
                    className={cn(
                        'flex items-end justify-between rounded-full bg-white/95 px-1.5 py-1 font-sans shadow-[0_6px_24px_rgba(0,0,0,0.16)] backdrop-blur-sm transition-[opacity,transform] duration-300 ease-out',
                        hidden ? 'pointer-events-none translate-y-4 opacity-0' : 'translate-y-0 opacity-100',
                    )}
                >
                    {/* Home */}
                    <AppLink href={items.home.href} onClick={goHome} className={ROUND}>
                        <Image src="/icons/home.svg" alt={labels.home} width={24} height={24} className="size-6" unoptimized />
                    </AppLink>

                    {/* Sections */}
                    <button type="button" onClick={sheet.openSheet} aria-label={labels.menu} className={cn(ROUND, 'text-ink')}>
                        <MenuIcon className="size-5" aria-hidden="true" />
                    </button>

                    {/* Compose: the bar's main button. Its slot is as tall as the other items, so the bar stays slim; the
                        taller circle stands on the same bottom line as the others and pokes out above the bar, with a ring
                        in the bar's colour (B1). */}
                    <span data-testid="compose-slot" className="relative h-11 w-14 shrink-0">
                        {canCompose && (
                            <Menu.Root>
                                <Menu.Trigger
                                    aria-label={labels.compose}
                                    className="group absolute bottom-0 left-1/2 flex size-14 -translate-x-1/2 items-center justify-center rounded-full bg-(image:--logo) text-white shadow-md ring-4 ring-white focus-ring"
                                >
                                    <Plus
                                        className="size-7 transition-transform duration-200 ease-out group-data-popup-open:rotate-45"
                                        strokeWidth={2.5}
                                        aria-hidden="true"
                                    />
                                </Menu.Trigger>
                                <ComposerMenuPopup align="center" />
                            </Menu.Root>
                        )}
                    </span>

                    {/* Next step */}
                    {main && mainLabel ? (
                        main.href ? (
                            <AppLink href={main.href} aria-label={mainLabel} className={ROUND}>
                                <StepIcon step={main.step} label={mainLabel} />
                            </AppLink>
                        ) : (
                            <button type="button" onClick={main.run ?? undefined} aria-label={mainLabel} className={ROUND}>
                                <StepIcon step={main.step} label={mainLabel} />
                            </button>
                        )
                    ) : (
                        <span aria-hidden="true" className="size-11 shrink-0" />
                    )}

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
