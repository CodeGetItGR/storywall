'use client';

import { Suspense, useCallback, useState } from 'react';

import { AddToCalendarSheet } from '@/components/feed/AddToCalendarSheet';
import { ComposerCard } from '@/components/feed/ComposerCard';
import { Countdown } from '@/components/feed/Countdown';
import { DraftInvitationBar } from '@/components/feed/draft/DraftInvitationBar';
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
import { FeedInvitationTopRow } from '@/components/feed/layout/FeedInvitationTopRow';
import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';
import { FeedModeSwitchTip } from '@/components/feed/layout/FeedModeSwitchTip';
import { FeedTop } from '@/components/feed/layout/FeedTop';
import type { FeedCoverTop } from '@/components/feed/layout/FeedTopFrame';
import { PageEndLine } from '@/components/feed/layout/PageEndLine';
import { PartnerBrandingPromptModal } from '@/components/feed/partner/PartnerBrandingPromptModal';
import { PendingThemeNotice } from '@/components/feed/PendingThemeNotice';
import { FeedPhaseCard } from '@/components/feed/phase/FeedPhaseCard';
import { PostModal } from '@/components/feed/PostModal';
import { FeedPromptPost } from '@/components/feed/prompt/FeedPromptPost';
import { PublishQueueCards } from '@/components/feed/PublishQueueCards';
import { LazyInvitationSetup } from '@/components/feed/setup/LazyInvitationSetup';
import { StoriesRow } from '@/components/feed/StoriesRow';
import { FeedTopBar } from '@/components/feed/topBar/FeedTopBar';
import { InvitationOpening } from '@/components/openings/InvitationOpening';
import { OpeningAgainButton } from '@/components/openings/OpeningAgainButton';
import { InstallAppBanner } from '@/components/pwa/InstallAppBanner';
import { StoryModal } from '@/components/story/StoryModal';
import { VendorProfilePrompt } from '@/components/vendors/VendorProfilePrompt';
import { useCanEditFeedPrompt } from '@/hooks/useCanEditFeedPrompt';
import { useElementSpan } from '@/hooks/useElementSpan';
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
import { useInvitationVisit } from '@/hooks/useInvitationVisit';
import { MD_MEDIA_QUERY, useMediaQuery } from '@/hooks/useMediaQuery';
import { usePendingFeedTheme } from '@/hooks/usePendingFeedTheme';
import { useRsvpPromptVisible } from '@/hooks/useRsvpPromptVisible';
import { useSharedRef } from '@/hooks/useSharedRef';
import { defaultLookWash } from '@/lib/defaultLook';
import { feedEndsWithPost } from '@/lib/feed/feedEnd';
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
        postCount,
        posts,
    } = useFeedPage();
    const member = useActiveMember();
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
    const feedItems = useFeedItems(posts, event.partnerBranding, { shown: hasPromptPost, postCount, always: canEditPrompt });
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
        memberId: member?.id ?? null,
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
    useInvitationVisit(invitation && !isRoleLoading && !isHost ? { eventId } : null);
    const wash = invitation && top.defaultLook ? defaultLookWash(top.defaultLook) : null;
    const coverEvent = useFeedPageTheme(event, top.pageBackground, top.backdrop, wash);
    // While the host edits, edit mode's own bar takes the bottom (FeedEditBar): no phone bar, no +, no Overview button.
    useHideMobileTabBar(editMode.editing, 'feed-editing');
    useHideComposerFab('feed-editing', editMode.editing);
    // KAN-320: the phase card above the first post and the bar, in the tab bar's place on phones. The bar holds the host's
    // Edit pencil, and brings the switch to the right sidebar on a computer.
    const { ref: columnRef, span: column } = useElementSpan();
    // The page's one element: measured for the bar, and given the focus after an opening.
    const pageElement = useSharedRef(columnRef, pageRef);
    const phase = useFeedPhaseParts({
        event,
        isHost,
        rsvpPending: shouldShowRSVP,
        pageMode,
        mode: feedMode.mode,
        selectMode: feedMode.select,
        frame: top.frame,
        editing: editMode.editing,
        canEdit: editMode.canEdit,
        startEditing,
        editRef: editPencil,
        hasSocialFeed: feedMode.available,
        column,
    });
    // The bar slides away while scrolling down, and is back when editing starts or ends.
    useHideMobileTabBarOnScroll(phase.active);
    const promptPost = hasPromptPost && (
        <FeedPromptPost author={event.title} text={promptText} edit={canEditPrompt ? promptEdit : null} pencilRef={promptPencil} />
    );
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
    const setup = useInvitationSetup({ event, editMode, feedMode, themeFailed: pendingTheme.showNotice, member });
    // KAN-344: on phones the switch sits in the header on Social Feed and over the Invitation's cover; a computer has it at
    // the top of the right sidebar (owner, 2026-12-29). Not while the host edits.
    const switchShown = feedMode.mode !== null && !editMode.editing;
    const isDesktop = useMediaQuery(MD_MEDIA_QUERY);
    const modeSwitch = feedMode.mode && switchShown && !isDesktop ? <FeedModeSwitch mode={feedMode.mode} onSelect={feedMode.select} /> : null;
    // An unpaid event's own bar, until edit mode's bar or the setup wizard takes over.
    const draft = event.status === 'DRAFT';
    const draftBar = draft && isHost && !editMode.editing && !setup.open;
    // The first time this browser shows the switch, a tip lights it up and says what it does. Not right after the wizard, whose
    // last screen says it.
    const switchTip = useFeedModeSwitchTip(switchShown && !setup.quiet && !opening.arriving);
    // A host's invitation with nothing on it yet asks them to press Edit.
    const emptyInvitation = showsEmptyInvitation({
        invitation,
        canEdit: editMode.canEdit,
        editing: editMode.editing,
        drawsBlocks: drawsInvitationBlocks(top.frame, shouldShowRSVP),
    });
    // The invitation's cover never has the round place and gift buttons (owner, 2026-12-22 and 2026-12-27).
    const coverButtons = !invitation;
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
    // The countdown leads the bar above the stories. An event without an invitation has no switch, so the header has room for it.
    const countdown = event.schedule.startAt ? <Countdown eventId={eventId} time={new Date(event.schedule.startAt).getTime()} /> : null;
    const headerCountdown = pageMode === 'single';
    // What the invitation ends with: a button that plays its opening again, then the line.
    const endLine = (
        <>
            {opening.playAgain && <OpeningAgainButton onPlay={opening.playAgain} />}
            <InvitationFooter />
        </>
    );
    const topParts = {
        cover: (topArt: FeedTopArt | null, coverSection: InvitationSection, coverTop: FeedCoverTop) => (
            <FeedCoverBlock
                event={coverEvent}
                topArt={topArt}
                isHost={isHost}
                wishlist={moduleFlags.wishlist}
                editing={editMode.editing}
                buttons={coverButtons}
                // With edit mode's photo tools, a graduate just added shows before it has a name or a photo.
                graduates={coverGraduates(coverSection, { withBlanks: Boolean(coverTop.graduatePhotoTool) })}
                graduatesCtx={coverTop.ctx}
                onAddGraduate={coverTop.onAddGraduate ?? addGraduate}
                graduatePhotoTool={coverTop.graduatePhotoTool}
            />
        ),
        coverRow: <FeedInvitationTopRow modeSwitch={modeSwitch} />,
        // Under the stories, which bring their own space (FeedTopFrame); signed-out visitors get it under the cover (KAN-246).
        dateRow: <EventInfoSection event={event} placeHref={feedPlaceHref(event)} className="mt-1 w-full px-4" />,
        bar: <FeedTopBar event={event} isHost={isHost} countdown={headerCountdown ? null : countdown} />,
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
        // Part of the last section. An empty invitation has it at the page's end, under the card that asks for sections.
        endLine: emptyInvitation ? null : endLine,
    };

    // What guests see differently from the host editing, for edit mode's preview.
    const guestParts = {
        cover: (topArt: FeedTopArt | null, coverSection: InvitationSection, coverTop: FeedCoverTop) => (
            <FeedCoverBlock
                event={coverEvent}
                topArt={topArt}
                isHost={false}
                wishlist={moduleFlags.wishlist}
                buttons={coverButtons}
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
                {/* Page: desktop keeps no room for a phone bar, so it makes it for the editing bar, which the preview hides with its tools. It takes the focus after an opening. */}
                <div
                    ref={pageElement}
                    className={cn(
                        'outline-none',
                        feedColumnClass(invitation && isReadyInvitation(event)),
                        editMode.editing && 'md:has-[.smd-editor]:pb-20',
                    )}
                >
                    {/* Header: the invitation has its switch over the cover instead */}
                    {!invitation && <Header modeSwitch={modeSwitch} countdown={headerCountdown ? countdown : null} />}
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
                    {emptyInvitation && (
                        <>
                            <EmptyInvitationCard onEdit={startEditing} />
                            <PageEndLine>{endLine}</PageEndLine>
                        </>
                    )}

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
                                                {/* Photo prompt: only for the host, who writes it here */}
                                                {canEditPrompt && promptPost}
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
                            {/* Phase card, when the plan has no posts */}
                            {!moduleFlags.posts && <div className="pb-24 md:pb-10">{phaseCard}</div>}
                        </section>
                    )}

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

                    {/* Not published: the bar, and the page's room for it */}
                    {draftBar && (
                        <>
                            <div aria-hidden="true" className="h-(--draft-pay-bar-h)" />
                            <DraftInvitationBar
                                eventId={eventId}
                                span={column}
                                onEdit={editMode.canEdit ? startEditing : null}
                                editRef={editPencil}
                            />
                        </>
                    )}

                    {/* Setup wizard */}
                    {setup.open && <LazyInvitationSetup event={event} hasSwitch={feedMode.mode !== null} onClose={setup.close} />}

                    {/* Partner card prompt */}
                    {isHost && !draft && !setup.quiet && <PartnerBrandingPromptModal eventId={eventId} prompt={event.partnerBrandingPrompt} />}

                    {/* Vendor profile prompt */}
                    {!isHost && !opening.arriving && <VendorProfilePrompt eventId={eventId} />}
                </div>
            </Suspense>
        </>
    );
}
