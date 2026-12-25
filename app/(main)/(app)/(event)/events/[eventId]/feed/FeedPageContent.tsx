'use client';

import { Suspense, useCallback, useState } from 'react';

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
import { FeedCountdownRow } from '@/components/feed/layout/FeedCountdownRow';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import { FeedInvitationTopRow } from '@/components/feed/layout/FeedInvitationTopRow';
import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';
import { FeedModeSwitchTip } from '@/components/feed/layout/FeedModeSwitchTip';
import { FeedTop } from '@/components/feed/layout/FeedTop';
import type { FeedCoverTop } from '@/components/feed/layout/FeedTopFrame';
import { PartnerBrandingPromptModal } from '@/components/feed/partner/PartnerBrandingPromptModal';
import { PendingThemeNotice } from '@/components/feed/PendingThemeNotice';
import { FeedPhaseCard } from '@/components/feed/phase/FeedPhaseCard';
import { PostModal } from '@/components/feed/PostModal';
import { FeedPromptPost } from '@/components/feed/prompt/FeedPromptPost';
import { PublishQueueCards } from '@/components/feed/PublishQueueCards';
import { FeedQuickActions } from '@/components/feed/quickActions/FeedQuickActions';
import { LazyInvitationSetup } from '@/components/feed/setup/LazyInvitationSetup';
import { StoriesRow } from '@/components/feed/StoriesRow';
import { InvitationOpening } from '@/components/openings/InvitationOpening';
import { OpeningAgainButton } from '@/components/openings/OpeningAgainButton';
import { InstallAppBanner } from '@/components/pwa/InstallAppBanner';
import { StoryModal } from '@/components/story/StoryModal';
import { VendorProfilePrompt } from '@/components/vendors/VendorProfilePrompt';
import { useCanEditFeedPrompt } from '@/hooks/useCanEditFeedPrompt';
import { useReportFeedClear } from '@/hooks/useFeedClear';
import { useFeedEditFocus } from '@/hooks/useFeedEditFocus';
import { useFeedEditMode } from '@/hooks/useFeedEditMode';
import { useFeedEditStartOn } from '@/hooks/useFeedEditStartOn';
import { useFeedEditTrigger } from '@/hooks/useFeedEditTrigger';
import { useFeedGraduatesRowPart } from '@/hooks/useFeedGraduatesRowPart';
import { useFeedItems } from '@/hooks/useFeedItems';
import { useFeedMode } from '@/hooks/useFeedMode';
import { useFeedModeSwitchTip } from '@/hooks/useFeedModeSwitchTip';
import { useFeedModuleBlockPart } from '@/hooks/useFeedModuleBlockPart';
import { useFeedPageTheme } from '@/hooks/useFeedPageTheme';
import { useFeedPhaseParts } from '@/hooks/useFeedPhaseParts';
import { useFeedPromptEdit } from '@/hooks/useFeedPromptEdit';
import { useFeedRsvpPart } from '@/hooks/useFeedRsvpPart';
import { useFeedTop } from '@/hooks/useFeedTop';
import { useHideComposerFab } from '@/hooks/useHideComposerFab';
import { useHideMobileTabBar } from '@/hooks/useHideMobileTabBar';
import { useHideMobileTabBarOnScroll } from '@/hooks/useHideMobileTabBarOnScroll';
import { useInvitationOpening } from '@/hooks/useInvitationOpening';
import { useInvitationSetup } from '@/hooks/useInvitationSetup';
import { usePendingFeedTheme } from '@/hooks/usePendingFeedTheme';
import { useRsvpPromptVisible } from '@/hooks/useRsvpPromptVisible';
import { defaultLookWash } from '@/lib/defaultLook';
import { feedEndsWithPost } from '@/lib/feed/feedEnd';
import { PROMPT_ONLY_SLOT } from '@/lib/feed/promptCards';
import { feedColumnClass } from '@/lib/feedColumn';
import { coverGraduates } from '@/lib/feedGraduates';
import { drawsInvitationBlocks, feedPlaceHref, showsEmptyInvitation } from '@/lib/feedMode';
import { feedPromptText } from '@/lib/feedSections';
import { isReadyInvitation } from '@/lib/feedStarterSections';
import type { FeedTopArt } from '@/lib/feedTopArt';
import type { InvitationSection } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';
import { useActiveMember } from '@/providers/EventProvider';

import { useFeedPage } from './FeedPageContext';

export function FeedPageContent() {
    const {
        currentMemberRsvpId,
        event,
        eventId,
        hasNextPage,
        isFetchingNextPage,
        isHost,
        isRoleLoading,
        loadMoreRef,
        loadingMoreLabel,
        moduleFlags,
        posts,
    } = useFeedPage();
    const top = useFeedTop(event);
    // The theme the wizard couldn't save: tried again here, and said so once if it still fails (KAN-345).
    const pendingTheme = usePendingFeedTheme(event, isHost);
    // The host's photo prompt goes between the posts (owner, 2026-12-11). KAN-344: the host edits it in place, so a host
    // who may change it gets its post even without a prompt, and the box starts from the prompt guests see: empty while
    // it is hidden.
    const promptText = feedPromptText(top.frame.feed);
    const canEditPrompt = useCanEditFeedPrompt(event, isHost);
    const { pencil: promptPencil, ...promptEdit } = useFeedPromptEdit(event, promptText ?? '', canEditPrompt);
    const hasPromptPost = promptText !== null || canEditPrompt;
    const feedItems = useFeedItems(posts, event.partnerBranding, hasPromptPost);
    const endsWithPost = feedEndsWithPost(feedItems, hasNextPage);
    const [storyId, setStoryId] = useState<string | null>(null);
    const shouldShowRSVP = useRsvpPromptVisible({
        eventId,
        isHost,
        rsvpAvailable: moduleFlags.rsvp,
        rsvpId: currentMemberRsvpId,
        deadline: event.schedule.rsvpDeadline ?? null,
    });
    // The invitation's whole form, or the strip on an event without Save my date.
    const { rsvp, guestRsvp } = useFeedRsvpPart({
        event,
        isHost,
        isRoleLoading,
        available: moduleFlags.rsvp,
        memberId: useActiveMember()?.id ?? null,
        rsvpId: currentMemberRsvpId,
        invitation: top.rsvpMoves,
        prompts: shouldShowRSVP,
    });
    const moduleBlock = useFeedModuleBlockPart(event);
    const editMode = useFeedEditMode(event, isHost, isRoleLoading);
    const { start: startEditing, finish: finishEditing, editPencil, cancelPill } = useFeedEditFocus(editMode.start, editMode.finish);
    const feedMode = useFeedMode(event);
    // null while the mode isn't known yet: the page keeps its loading state. Edit mode is the Invitation's (KAN-344): while
    // the host edits, a Social Feed pick from elsewhere (a link, the stored pick) can't swap the page under the editor.
    const pageMode = editMode.editing ? 'invitation' : feedMode.pageMode;
    // The invitation has no header; its phone bar is the same bar as Social Feed's (KAN-344).
    const invitation = pageMode === 'invitation';
    // The invitation arrives closed the first time a guest opens it (KAN-349).
    const { pageRef, ...opening } = useInvitationOpening({
        event,
        top,
        invitation: invitation && !editMode.editing,
        isHost,
        settled: editMode.settled,
    });
    // What the layout opens by itself waits for this: it would come up under the opening.
    useReportFeedClear(eventId, pageMode !== null && !opening.arriving);
    const wash = invitation && top.defaultLook ? defaultLookWash(top.defaultLook) : null;
    const coverEvent = useFeedPageTheme(event, top.pageBackground, top.backdrop, wash);
    // While the host edits, edit mode's own bar takes the bottom (FeedEditBar): no phone bar, no +, no Overview button.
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
        canEdit: editMode.canEdit,
        startEditing,
        hasSocialFeed: feedMode.available,
    });
    // The bar stays put; today's tab bar still slides away while scrolling down.
    useHideMobileTabBarOnScroll(!phase.active);
    // Drawn at each of its places; only the place being edited shows the text box.
    function promptPost(slot: string) {
        return (
            hasPromptPost && (
                <FeedPromptPost
                    author={event.title}
                    text={promptText}
                    edit={canEditPrompt ? promptEdit : null}
                    pencilRef={promptPencil}
                    slot={slot}
                />
            )
        );
    }
    const phaseCard = phase.card && <FeedPhaseCard kind={phase.card} event={event} promptText={phase.promptText} />;
    // Edit mode is the Invitation's (KAN-344): the Overview's Start editing (?edit=blocks) and a Graduation event's empty
    // top on Social Feed switch to it first.
    const showSocialFeed = useCallback(() => feedMode.select('feed'), [feedMode]);
    const startOnInvitation = useCallback(() => {
        if (feedMode.available && feedMode.mode !== 'invitation') feedMode.select('invitation');
        startEditing();
    }, [feedMode, startEditing]);
    useFeedEditTrigger({ settled: editMode.settled, canEdit: editMode.canEdit, start: startOnInvitation });
    // A new event's setup wizard, over the Invitation.
    const setup = useInvitationSetup({ event, editMode, feedMode, themeFailed: pendingTheme.showNotice });
    // KAN-344: the switch sits in the header on Social Feed and in the Invitation's top row; not while the host edits.
    const modeSwitch = feedMode.mode && !editMode.editing ? <FeedModeSwitch mode={feedMode.mode} onSelect={feedMode.select} /> : null;
    // The first time this browser shows the switch, a tip lights it up and says what it does.
    const switchTip = useFeedModeSwitchTip(modeSwitch !== null && !setup.open && !opening.arriving);
    // The Edit pencil: desktop only, in the Invitation's top row (phones have it in the bar).
    const invitationPencil = editMode.canEdit && !editMode.editing ? <FeedEditPencil ref={editPencil} onClick={startEditing} /> : null;
    // A host's invitation with nothing on it yet asks them to press Edit.
    const emptyInvitation = showsEmptyInvitation({
        invitation,
        canEdit: editMode.canEdit,
        editing: editMode.editing,
        drawsBlocks: drawsInvitationBlocks(top.frame, shouldShowRSVP),
    });
    // The invitation's cover never has the round place buttons, with or without a Places section (owner, 2026-12-22).
    const coverPlaces = !invitation;
    // A Graduation event's empty top starts edit mode on the cover's settings, which hold the graduates (KAN-306).
    const { startOn, startEditingOn } = useFeedEditStartOn(startOnInvitation, editMode.editing);
    const startOnCover = useCallback(() => startEditingOn('cover'), [startEditingOn]);
    const addGraduate = editMode.canEdit && !editMode.editing ? startOnCover : undefined;
    // The theme notice's Pick theme: edit mode with its themes open.
    const { dismiss: dismissThemeNotice } = pendingTheme;
    const pickTheme = useCallback(() => {
        dismissThemeNotice();
        startEditingOn('theme');
    }, [dismissThemeNotice, startEditingOn]);
    // A Graduation event's date and place row, with its buttons, under the graduates (KAN-306).
    const graduatesRow = useFeedGraduatesRowPart(coverEvent, moduleFlags.wishlist, editMode.editing);
    const topParts = {
        cover: (topArt: FeedTopArt | null, coverSection: InvitationSection, coverTop: FeedCoverTop) => (
            <FeedCoverBlock
                event={coverEvent}
                topArt={topArt}
                isHost={isHost}
                wishlist={moduleFlags.wishlist}
                editing={editMode.editing}
                places={coverPlaces}
                // With edit mode's photo tools, a graduate just added shows before it has a name or a photo.
                graduates={coverGraduates(coverSection, { withBlanks: Boolean(coverTop.graduatePhotoTool) })}
                graduatesCtx={coverTop.ctx}
                onAddGraduate={coverTop.onAddGraduate ?? addGraduate}
                graduatePhotoTool={coverTop.graduatePhotoTool}
            />
        ),
        // Social Feed and the plain feed (FeedTopFrame); signed-out visitors get it under the cover (KAN-246).
        dateRow: <EventInfoSection event={event} placeHref={feedPlaceHref(event)} className="mt-3 w-full px-4" />,
        countdown: <FeedCountdownRow eventId={eventId} time={event.schedule.startAt ? new Date(event.schedule.startAt).getTime() : 0} />,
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
        // The phase card asks for RSVP where it shows. The form's code comes after the page: only its own place waits.
        rsvp: phase.card !== 'rsvp' && rsvp ? <Suspense fallback={null}>{rsvp}</Suspense> : null,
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
                places={coverPlaces}
                graduates={coverGraduates(coverSection)}
                graduatesCtx={coverTop.ctx}
            />
        ),
        rsvp: guestRsvp,
    };

    // Social Feed draws none of its sections above the posts: the photo prompt goes between them (KAN-344).
    const feedTop = <FeedTop view={top} mode={pageMode ?? 'single'} {...topParts} />;

    function openStoryModal(nextStoryId: string) {
        setStoryId(nextStoryId);
    }

    function closeStoryModal() {
        setStoryId(null);
    }

    // The mode lives on this device, and so does whether its opening was seen: until they're known the page keeps its
    // loading state, so it never flashes the wrong mode, or the invitation before its opening.
    // The opening stands first in both returns, so the one overlay stays while the page arrives under it.
    const overlay = <InvitationOpening opening={opening} event={event} view={top} />;
    const skeleton = <FeedPageSkeleton header={feedMode.expected === 'invitation' ? 'hidden' : 'shown'} />;
    if (pageMode === null || opening.waiting) {
        return (
            <>
                {/* Opening */}
                {overlay}
                {skeleton}
            </>
        );
    }

    return (
        <>
            {/* Opening */}
            {overlay}
            {/* Its own boundary: a part loading its code under the opening would otherwise hide the opening too */}
            <Suspense fallback={skeleton}>
                {/* Page: desktop keeps no room for a phone bar, so it makes it for the editing bar. It takes the focus after an opening. */}
                <div
                    ref={pageRef}
                    className={cn('outline-none', feedColumnClass(invitation && isReadyInvitation(event)), editMode.editing && 'md:pb-20')}
                >
                    {/* Header: the invitation has a top row instead */}
                    {!invitation && <Header modeSwitch={modeSwitch} />}
                    {/* Invitation top row */}
                    {invitation && !editMode.editing && <FeedInvitationTopRow pencil={invitationPencil} modeSwitch={modeSwitch} />}
                    {/* What the switch does, once */}
                    <FeedModeSwitchTip tip={switchTip} />
                    {/* Theme notice */}
                    {isHost && pendingTheme.showNotice && !editMode.editing && (
                        <PendingThemeNotice onPick={editMode.canEdit ? pickTheme : undefined} onDismiss={dismissThemeNotice} />
                    )}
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
                            startOn={startOn}
                            onSocialFeed={feedMode.mode ? showSocialFeed : undefined}
                            // While edit mode loads, room for its row.
                            fallback={
                                <>
                                    <div className="h-14 sm:h-15" />
                                    {feedTop}
                                </>
                            }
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
                                    {/* Boy or Girl? prompt: the fixed card (KAN-344) */}
                                    <HeOrShePromptCard eventId={eventId} eventType={event.eventType} enabled={moduleFlags.he_or_she} />
                                    {/* Phase card */}
                                    {phaseCard}
                                    <div className="flex flex-col">
                                        {posts.length === 0 ? (
                                            <>
                                                {promptPost(PROMPT_ONLY_SLOT)}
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

                    {/* Watch the opening again */}
                    {opening.playAgain && <OpeningAgainButton onPlay={opening.playAgain} />}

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

                    {/* Setup wizard */}
                    {setup.open && <LazyInvitationSetup event={event} onClose={setup.close} />}

                    {/* Partner card prompt */}
                    {isHost && !setup.open && <PartnerBrandingPromptModal eventId={eventId} prompt={event.partnerBrandingPrompt} />}

                    {/* Vendor profile prompt */}
                    {!isHost && !opening.arriving && <VendorProfilePrompt eventId={eventId} />}
                </div>
            </Suspense>
        </>
    );
}
