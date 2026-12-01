'use client';

import { useTranslations } from 'next-intl';
import type { ComponentType, ReactNode } from 'react';

import { ComposerCard } from '@/components/feed/ComposerCard';
import { EventInfoSection } from '@/components/feed/EventInfoSection';
import { FeedPostList } from '@/components/feed/FeedPostList';
import { Header } from '@/components/feed/Header';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';
import { MembersOnlyLock } from '@/components/feed/membersOnly/MembersOnlyLock';
import { StoriesRow } from '@/components/feed/StoriesRow';
import { DesktopNavRail } from '@/components/layout/DesktopNavRail';
import { MobileTabBar } from '@/components/layout/MobileTabBar';
import { RightContextPanel } from '@/components/layout/RightContextPanel';
import { useHideComposerFab } from '@/hooks/useHideComposerFab';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { FeedItem } from '@/lib/feed/partnerBranding';
import { feedPlaceHref } from '@/lib/feedMode';
import type { InvitationSection } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';

import { PhaseActionBar } from './PhaseActionBar';
import type { FeedPhase, PhaseCardKind } from './phaseActions';
import { PhaseCard, type PhaseCardData } from './PhaseCard';
import { PhaseJoinSheet, PhaseSectionsSheet } from './PhaseSheets';
import { PhaseSidePanel } from './PhaseSidePanel';
import { usePhaseNav } from './usePhaseNav';
import { usePhaseSheets } from './usePhaseSheets';

export type PhaseSocialFeedProps = {
    event: EventDetailResponseDto;
    phase: FeedPhase;
    card: PhaseCardKind | null;
    cardData: PhaseCardData;
    // The host's sections in their order, for ☰.
    sections: readonly InvitationSection[];
    items: FeedItem[];
    signedOut: boolean;
    // Where the bar's actions go at 1280 px: a row under the card, or the right panel.
    desktop: 'row' | 'panel';
    // The page's theme scope (the event's backdrop), as EventThemeScope draws it in the app.
    Scope: ComponentType<{ children: ReactNode }>;
    joinHref: string;
    // Phones: the bar floats above today's tab bar, or takes its place (Home and the account join the bar).
    phoneNav?: 'tabBar' | 'bar';
};

function noop() {}

// KAN-320 prototype: the Social Feed with the posts first, one phase card above them and the action bar. Built from
// the real cover, stories, composer and posts.
export function PhaseSocialFeed({
    event,
    phase,
    card,
    cardData,
    sections,
    items,
    signedOut,
    desktop,
    Scope,
    joinHref,
    phoneNav = 'tabBar',
}: PhaseSocialFeedProps) {
    const t = useTranslations('FeedLayout.locked');
    const sheets = usePhaseSheets();
    // The bar's main button takes over from the floating compose button: one less thing floating over the feed.
    useHideComposerFab('kan-320-prototype');
    const phoneNavigation = usePhaseNav(event);
    // Signed out there is no tab bar to replace.
    const replacesTabBar = phoneNav === 'bar' && !signedOut;
    const bar = { eventId: event.id, phase, signedOut, onOpenSections: sheets.openSections, onGated: sheets.openJoin };

    return (
        <div className="h-screen">
            {/* Nav rail */}
            {!signedOut && <DesktopNavRail />}

            <main className={cn('no-scrollbar h-full overflow-y-auto', !signedOut && 'md:ml-20')}>
                <Scope>
                    <div className="flex">
                        {/* Feed */}
                        <div className="min-w-0 flex-1">
                            <div className="mx-auto flex w-full flex-col pb-32 md:pb-16 lg:max-w-2xl">
                                {/* Header */}
                                <Header countdownTime={Date.parse(event.schedule.startAt ?? '')} eventId={event.id} />

                                {/* Cover */}
                                <FeedCoverBlock event={event} isHost={false} wishlist clearPill />

                                {/* Invitation | Social Feed switch */}
                                <div className="relative z-10 -mt-4.5 flex justify-center">
                                    <FeedModeSwitch mode="feed" onSelect={noop} />
                                </div>

                                {/* Date and place */}
                                <EventInfoSection event={event} placeHref={feedPlaceHref(event)} className="mt-3 w-full px-4" />

                                {/* Stories */}
                                {!signedOut && (
                                    <section className="mt-1">
                                        <StoriesRow eventId={event.id} onOpenStoryAction={noop} />
                                    </section>
                                )}

                                {/* Posts */}
                                <section className="mt-4 flex flex-col">
                                    {!signedOut && <ComposerCard />}

                                    {/* Phase card */}
                                    {card && <PhaseCard kind={card} event={event} data={cardData} />}

                                    {/* Desktop actions: a row under the card */}
                                    {desktop === 'row' && (
                                        <div className="hidden md:block">
                                            <PhaseActionBar {...bar} look="row" />
                                        </div>
                                    )}

                                    {signedOut ? (
                                        <MembersOnlyLock title={t('feed')} joinHref={joinHref} />
                                    ) : (
                                        <FeedPostList items={items} partnerBranding={null} eventId={event.id} endsWithPost={false} />
                                    )}
                                </section>
                            </div>
                        </div>

                        {/* Right panel */}
                        {desktop === 'panel' ? (
                            <PhaseSidePanel
                                bar={bar}
                                sections={sections}
                                eventType={event.eventType}
                                tools={!signedOut}
                                onSelectSection={sheets.selectSection}
                            />
                        ) : (
                            !signedOut && <RightContextPanel />
                        )}
                    </div>
                </Scope>
            </main>

            {/* Phone action bar: above the tab bar, or at the bottom edge without one */}
            <div
                className={cn(
                    'fixed inset-x-3 z-40 md:hidden',
                    signedOut || replacesTabBar ? 'bottom-[calc(env(safe-area-inset-bottom,0px)+0.75rem)]' : 'bottom-[calc(var(--tab-bar-h)+0.5rem)]',
                )}
            >
                <PhaseActionBar {...bar} look="float" nav={replacesTabBar ? phoneNavigation.nav : null} />
            </div>

            {/* Tab bar */}
            {!signedOut &&
                (replacesTabBar ? (
                    <div className="hidden md:block">
                        <MobileTabBar />
                    </div>
                ) : (
                    <MobileTabBar />
                ))}

            {/* ☰ sheet and the join step */}
            <PhaseSectionsSheet
                open={sheets.sectionsOpen}
                onClose={sheets.close}
                sections={sections}
                eventType={event.eventType}
                onSelect={sheets.selectSection}
                links={replacesTabBar ? phoneNavigation.links : []}
            />
            <PhaseJoinSheet action={sheets.joinAction} onClose={sheets.close} joinHref={joinHref} />
        </div>
    );
}
