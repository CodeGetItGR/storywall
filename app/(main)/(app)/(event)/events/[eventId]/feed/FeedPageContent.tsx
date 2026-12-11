'use client';

import { useCallback, useState } from 'react';

import { AddToCalendarSheet } from '@/components/feed/AddToCalendarSheet';
import { ComposerCard } from '@/components/feed/ComposerCard';
import { FeedEditPencil } from '@/components/feed/edit/FeedEditPencil';
import { LazyFeedEditTop } from '@/components/feed/edit/LazyFeedEditTop';
import { EmptyInvitationCard } from '@/components/feed/EmptyInvitationCard';
import { EventInfoSection } from '@/components/feed/EventInfoSection';
import { FeedEmptyState } from '@/components/feed/FeedEmptyState';
import { FeedPageSkeleton } from '@/components/feed/FeedPageSkeleton';
import { FeedPostList } from '@/components/feed/FeedPostList';
import { GuestOfferCard } from '@/components/feed/guestOffer/GuestOfferCard';
import { Header } from '@/components/feed/Header';
import { HeOrShePromptCard } from '@/components/feed/HeOrShePromptCard';
import { InvitationFooter } from '@/components/feed/InvitationFooter';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';
import { FeedRsvpBlock } from '@/components/feed/layout/FeedRsvpBlock';
import { FeedTop } from '@/components/feed/layout/FeedTop';
import type { FeedCoverTop } from '@/components/feed/layout/FeedTopFrame';
import { PartnerBrandingPromptModal } from '@/components/feed/partner/PartnerBrandingPromptModal';
import { FeedPhaseCard } from '@/components/feed/phase/FeedPhaseCard';
import { PostModal } from '@/components/feed/PostModal';
import { FeedPromptPost } from '@/components/feed/prompt/FeedPromptPost';
import { PublishQueueCards } from '@/components/feed/PublishQueueCards';
import { FeedQuickActions } from '@/components/feed/quickActions/FeedQuickActions';
import { StoriesRow } from '@/components/feed/StoriesRow';
import { InstallAppBanner } from '@/components/pwa/InstallAppBanner';
import { StoryModal } from '@/components/story/StoryModal';
import { VendorProfilePrompt } from '@/components/vendors/VendorProfilePrompt';
import { useFeedEditCoverStart } from '@/hooks/useFeedEditCoverStart';
import { useFeedEditFocus } from '@/hooks/useFeedEditFocus';
import { useFeedEditMode } from '@/hooks/useFeedEditMode';
import { useFeedEditTrigger } from '@/hooks/useFeedEditTrigger';
import { useFeedGraduatesRowPart } from '@/hooks/useFeedGraduatesRowPart';
import { useFeedItems } from '@/hooks/useFeedItems';
import { useFeedMode } from '@/hooks/useFeedMode';
import { useFeedModuleBlockPart } from '@/hooks/useFeedModuleBlockPart';
import { useFeedPageTheme } from '@/hooks/useFeedPageTheme';
import { useFeedPhaseParts } from '@/hooks/useFeedPhaseParts';
import { useFeedSectionPart } from '@/hooks/useFeedSectionPart';
import { useFeedTop } from '@/hooks/useFeedTop';
import { useHideComposerFab } from '@/hooks/useHideComposerFab';
import { useHideMobileTabBar } from '@/hooks/useHideMobileTabBar';
import { useHideMobileTabBarOnScroll } from '@/hooks/useHideMobileTabBarOnScroll';
import { useRsvpPromptVisible } from '@/hooks/useRsvpPromptVisible';
import { feedEndsWithPost } from '@/lib/feed/feedEnd';
import { showsPlaces } from '@/lib/feedEventDetails';
import { coverGraduates } from '@/lib/feedGraduates';
import { drawsInvitationBlocks, feedPlaceHref, showsEmptyInvitation } from '@/lib/feedMode';
import { feedPromptText, hasFeedSection } from '@/lib/feedSections';
import type { FeedTopArt } from '@/lib/feedTopArt';
import type { InvitationSection } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';

import { useFeedPage } from './FeedPageContext';

export function FeedPageContent() {
    const { currentMemberRsvpId, event, eventId, hasNextPage, isFetchingNextPage, isHost, isRoleLoading, loadMoreRef, loadingMoreLabel, moduleFlags, posts } =
        useFeedPage();
    const top = useFeedTop(event);
    // The host's photo prompt goes between the posts (owner, 2026-12-11).
    const promptText = feedPromptText(top.frame.feed);
    const feedItems = useFeedItems(posts, event.partnerBranding, promptText !== null);
    const endsWithPost = feedEndsWithPost(feedItems, hasNextPage);
    const [storyId, setStoryId] = useState<string | null>(null);
    const shouldShowRSVP = useRsvpPromptVisible({
        eventId,
        isHost,
        rsvpAvailable: moduleFlags.rsvp,
        rsvpId: currentMemberRsvpId,
        deadline: event.schedule.rsvpDeadline ?? null,
    });
    const moduleBlock = useFeedModuleBlockPart(event);
    const drawFeedSection = useFeedSectionPart(event, top.ctx.media);
    const coverEvent = useFeedPageTheme(event, top.pageBackground, top.backdrop);
    const editMode = useFeedEditMode(event, isHost, isRoleLoading);
    const { start: startEditing, finish: finishEditing, editPencil, cancelPill } = useFeedEditFocus(editMode.start, editMode.finish);
    const feedMode = useFeedMode(event);
    // null while the mode isn't known yet: the page keeps its loading state.
    const { pageMode } = feedMode;
    // The invitation takes the whole phone: the switch to Social Feed brings the header and the tab bar back.
    const invitation = pageMode === 'invitation';
    useHideMobileTabBar(invitation, 'feed-invitation');
    // Nothing at the bottom of the invitation on phones, not even the + (KAN-320): guests switch to Social Feed to post.
    useHideComposerFab('feed-invitation', invitation);
    // Nothing at the bottom while the host edits either (KAN-320): no bar, no +, no Overview button.
    useHideMobileTabBar(editMode.editing, 'feed-editing');
    useHideComposerFab('feed-editing', editMode.editing);
    // KAN-320: the phase card above the first post and, on phones, the bar in the tab bar's place.
    const phase = useFeedPhaseParts({
        event,
        isHost,
        rsvpPending: shouldShowRSVP,
        pageMode,
        selectMode: feedMode.select,
        frame: top.frame,
        editing: editMode.editing,
    });
    // The bar stays put; today's tab bar still slides away while scrolling down.
    useHideMobileTabBarOnScroll(!phase.active);
    // The host's Feed section the card already shows isn't drawn a second time, and the photo prompt is drawn between the
    // posts instead (owner, 2026-12-11).
    const { twin } = phase;
    const feedSection = useCallback(
        (section: InvitationSection) => (section.type === twin || section.type === 'feedPrompt' ? null : drawFeedSection(section)),
        [drawFeedSection, twin],
    );
    const promptPost = promptText !== null && <FeedPromptPost author={event.title} text={promptText} />;
    const phaseCard = phase.card && <FeedPhaseCard kind={phase.card} event={event} promptText={phase.promptText} />;
    // The Overview's Start editing (?edit=blocks) opens the invitation.
    const startFromLink = useCallback(() => {
        if (feedMode.available) feedMode.select('invitation');
        startEditing();
    }, [feedMode, startEditing]);
    useFeedEditTrigger({ settled: editMode.settled, canEdit: editMode.canEdit, start: startFromLink });
    const modeSwitch =
        feedMode.mode &&
        (editMode.editing ? (
            // No switch while editing: the host edits the mode they were in. Its room stays, so nothing jumps.
            <div className="h-4.5" />
        ) : (
            // Centred on the cover's bottom edge, half over it. It scrolls away with the cover.
            <div className="relative z-10 -mt-4.5 flex justify-center">
                <FeedModeSwitch
                    mode={feedMode.mode}
                    onSelect={feedMode.select}
                    onEdit={editMode.canEdit ? startEditing : undefined}
                    editRef={editPencil}
                />
            </div>
        ));
    // A host's invitation with nothing on it yet asks them to press Edit.
    const emptyInvitation = showsEmptyInvitation({
        invitation,
        canEdit: editMode.canEdit,
        editing: editMode.editing,
        drawsBlocks: drawsInvitationBlocks(top.frame, shouldShowRSVP),
    });
    // While the invitation shows its own Places, the cover leaves out its place buttons (KAN-293).
    const coverPlaces = !(invitation && showsPlaces(top.frame.middle));
    // A Graduation event's empty top starts edit mode on the cover's settings, which hold the graduates (KAN-306).
    const coverStart = useFeedEditCoverStart(startEditing, editMode.editing);
    const addGraduate = editMode.canEdit && !editMode.editing && editMode.scope === 'all' ? coverStart.startCoverEditing : undefined;
    // A Graduation event's date and place row, with its buttons, under the graduates (KAN-306).
    const graduatesRow = useFeedGraduatesRowPart(coverEvent, moduleFlags.wishlist, editMode.editing);
    const topParts = {
        cover: (topArt: FeedTopArt | null, coverSection: InvitationSection, coverTop: FeedCoverTop) => (
            <FeedCoverBlock
                event={coverEvent}
                topArt={topArt}
                isHost={isHost}
                wishlist={moduleFlags.wishlist}
                clearPill={Boolean(modeSwitch)}
                editing={editMode.editing}
                places={coverPlaces}
                // With edit mode's photo tools, a graduate just added shows before it has a name or a photo.
                graduates={coverGraduates(coverSection, { withBlanks: Boolean(coverTop.graduatePhotoTool) })}
                graduatesCtx={coverTop.ctx}
                onAddGraduate={coverTop.onAddGraduate ?? addGraduate}
                graduatePhotoTool={coverTop.graduatePhotoTool}
            />
        ),
        // Social Feed mode only (FeedTopFrame); signed-out visitors get it under the cover (KAN-246).
        dateRow: <EventInfoSection event={event} placeHref={feedPlaceHref(event)} className="mt-3 w-full px-4" />,
        graduatesRow,
        stories: moduleFlags.stories && (
            // On a Save my date theme the row sits on the page's own background: inside the scope that draws
            // the backdrop, so it follows a theme held in edit mode too.
            <section
                id="stories"
                className="top-0 bg-event/90 backdrop-blur-sm [.feed-backdrop_&]:bg-transparent [.feed-backdrop_&]:backdrop-blur-none"
            >
                <StoriesRow eventId={eventId} onOpenStoryAction={openStoryModal} />
            </section>
        ),
        // The phase card asks for RSVP where it shows.
        rsvp: shouldShowRSVP && phase.card !== 'rsvp' ? <FeedRsvpBlock eventId={eventId} deadline={event.schedule.rsvpDeadline ?? null} /> : null,
        moduleBlock,
    };

    // What guests see differently from the host editing, for edit mode's preview.
    const guestParts = {
        cover: (topArt: FeedTopArt | null, coverSection: InvitationSection, coverTop: FeedCoverTop) => (
            <FeedCoverBlock
                event={coverEvent}
                topArt={topArt}
                isHost={false}
                wishlist={moduleFlags.wishlist}
                clearPill={Boolean(modeSwitch)}
                places={coverPlaces}
                graduates={coverGraduates(coverSection)}
                graduatesCtx={coverTop.ctx}
            />
        ),
        rsvp: moduleFlags.rsvp ? <FeedRsvpBlock eventId={eventId} deadline={event.schedule.rsvpDeadline ?? null} /> : null,
    };

    // While edit mode loads, room for its row. Without a switch, the Edit pencil alone, centred under the cover.
    const editRow = editMode.editing ? (
        <div className="h-[61px] sm:h-[65px]" />
    ) : (
        editMode.canEdit &&
        !modeSwitch && (
            <div className="mt-3 flex justify-center">
                <FeedEditPencil ref={editPencil} onClick={startEditing} />
            </div>
        )
    );

    // Feed mode's sections go to the member page only: edit mode draws its own, where a pinned photo takes no tap.
    const feedTop = (
        <FeedTop
            view={top}
            mode={pageMode ?? 'single'}
            modeSwitch={modeSwitch}
            editRow={editRow}
            {...topParts}
            feedSection={feedSection}
        />
    );

    function openStoryModal(nextStoryId: string) {
        setStoryId(nextStoryId);
    }

    function closeStoryModal() {
        setStoryId(null);
    }

    // The mode lives on this device: until it's known the page keeps its loading state, so it never flashes the wrong mode.
    if (pageMode === null) return <FeedPageSkeleton header={feedMode.expected === 'invitation' ? 'hidden' : 'shown'} />;

    return (
        <div className="mx-auto flex w-full flex-col lg:max-w-2xl" data-tab-bar-away={invitation || undefined}>
            {/* Header: the invitation has none */}
            {!invitation && <Header countdownTime={event.schedule.startAt ? new Date(event.schedule.startAt).getTime() : 0} eventId={eventId} />}
            {/* Install */}
            <InstallAppBanner />
            {/* Invitation blocks, stories and RSVP */}
            {editMode.editing ? (
                <LazyFeedEditTop
                    event={event}
                    scope={editMode.scope}
                    guest={guestParts}
                    onDone={finishEditing}
                    cancelRef={cancelPill}
                    startOnCover={coverStart.startOnCover}
                    fallback={feedTop}
                    mode={pageMode}
                    modeSwitch={modeSwitch}
                    {...topParts}
                />
            ) : (
                feedTop
            )}

            {/* Empty invitation: hosts only */}
            {emptyInvitation && <EmptyInvitationCard onEdit={startEditing} />}

            {/* Posts: Feed mode and the one page */}
            {pageMode !== 'invitation' && (
                <section id="posts">
                    {moduleFlags.posts && (
                        <div
                            className={cn('flex flex-col px-0', {
                                // A last post reaches the page's end: on phones it takes the tab bar's room itself (PostCard).
                                '-mb-[calc(var(--tab-bar-h)+var(--overview-fab-room,0px))] md:mb-0': endsWithPost,
                                'pb-24 md:pb-16': !endsWithPost,
                                'mt-4':
                                    (!moduleFlags.stories || !top.drawsMiddle || pageMode === 'feed') &&
                                    !(shouldShowRSVP && top.frame.rsvp && pageMode !== 'feed'),
                            })}
                        >
                            <ComposerCard />
                            {/* Quick actions, with a vendor's own tools first */}
                            <FeedQuickActions event={event} isHost={isHost} />
                            <PublishQueueCards />
                            {/* Guest offer */}
                            <GuestOfferCard eventId={eventId} isHost={isHost} />
                            {/* Boy or Girl? prompt: the fixed card, unless the host placed the section */}
                            {!hasFeedSection(top.sections, 'feedHeOrShe') && (
                                <HeOrShePromptCard eventId={eventId} eventType={event.eventType} enabled={moduleFlags.he_or_she} />
                            )}
                            {/* Phase card */}
                            {phaseCard}
                            <div className="flex flex-col">
                                {posts.length === 0 ? (
                                    <>
                                        {promptPost}
                                        <FeedEmptyState />
                                    </>
                                ) : (
                                    <FeedPostList
                                        items={feedItems}
                                        partnerBranding={event.partnerBranding}
                                        eventId={eventId}
                                        endsWithPost={endsWithPost}
                                        prompt={promptPost}
                                    />
                                )}
                                <div ref={loadMoreRef} className="-mt-1 h-1" />
                                {isFetchingNextPage && <p className="on-page py-2 text-center text-sm text-ink-muted">{loadingMoreLabel}</p>}
                            </div>
                        </div>
                    )}
                    {/* Quick actions and vendor tools, when the plan has no posts */}
                    {!moduleFlags.posts && (
                        <div className="pb-24 md:pb-10">
                            <FeedQuickActions event={event} isHost={isHost} />
                            {/* Phase card */}
                            {phaseCard}
                        </div>
                    )}
                </section>
            )}

            {/* Footer */}
            {invitation && <InvitationFooter />}

            {/* Add to calendar, from the bar's Save date */}
            {phase.active && phase.calendar.available && (
                <AddToCalendarSheet
                    open={phase.calendar.open}
                    onClose={phase.calendar.closeSheet}
                    entries={phase.calendar.entries}
                    selectedIndex={phase.calendar.selectedIndex}
                    onSelectEntry={phase.calendar.selectEntry}
                    links={phase.calendar.links}
                />
            )}

            <PostModal />

            {/* Story Popup */}
            <StoryModal open={storyId !== null} storyId={storyId} onCloseAction={closeStoryModal} />

            {/* Partner card prompt */}
            {isHost && <PartnerBrandingPromptModal eventId={eventId} prompt={event.partnerBrandingPrompt} />}

            {/* Vendor profile prompt */}
            {!isHost && <VendorProfilePrompt eventId={eventId} />}
        </div>
    );
}
