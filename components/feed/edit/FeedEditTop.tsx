'use client';

import { closestCenter, DndContext } from '@dnd-kit/core';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useTranslations } from 'next-intl';
import { type ReactNode, type Ref, useCallback, useMemo } from 'react';

import { FeedAddSectionSheet } from '@/components/feed/edit/FeedAddSectionSheet';
import { FeedBlockPlaceholder } from '@/components/feed/edit/FeedBlockPlaceholder';
import { FeedBlockSheet } from '@/components/feed/edit/FeedBlockSheet';
import { FeedEditBar } from '@/components/feed/edit/FeedEditBar';
import { FeedEditBlock } from '@/components/feed/edit/FeedEditBlock';
import { FeedEditHistory } from '@/components/feed/edit/FeedEditHistory';
import { FeedEditInvitationSection } from '@/components/feed/edit/FeedEditInvitationSection';
import { FeedEditOpening } from '@/components/feed/edit/FeedEditOpening';
import { FeedEditRow } from '@/components/feed/edit/FeedEditRow';
import { FeedEditThemeSheet } from '@/components/feed/edit/FeedEditThemeSheet';
import { FeedPremiumTiles } from '@/components/feed/edit/FeedPremiumTiles';
import { feedPreviewParts } from '@/components/feed/edit/feedPreviewParts';
import { FeedSectionHeightHandle } from '@/components/feed/edit/FeedSectionHeightHandle';
import { FeedEditTour } from '@/components/feed/edit/tour/FeedEditTour';
import { FeedLook, FeedNative } from '@/components/feed/layout/FeedLook';
import { feedLookParts } from '@/components/feed/layout/FeedLookTop';
import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';
import { FeedTopFrame, type FeedTopParts, type FeedTopProps, PLAIN_PARTS } from '@/components/feed/layout/FeedTopFrame';
import { LazyInvitationRsvpPicture } from '@/components/feed/rsvp/LazyInvitationRsvp';
import { SettingsPartEditor } from '@/components/manage/settings/SettingsPartEditor';
import { EditorConflictDialog } from '@/components/saveMyDate/editor/EditorConflictDialog';
import { EditorLeaveDialog } from '@/components/saveMyDate/editor/EditorLeaveDialog';
import { DeleteSectionDialog } from '@/components/saveMyDate/editor/sections/DeleteSectionDialog';
import { InlineTextEditing } from '@/components/saveMyDate/editor/text/InlineTextEditing';
import { useInvitationFonts } from '@/hooks/useAdminInvitationThemes';
import { useCloseSheetOnPageTyping } from '@/hooks/useCloseSheetOnPageTyping';
import { useDraftPhotoRoom } from '@/hooks/useDraftPhotoRoom';
import { useElementSpan } from '@/hooks/useElementSpan';
import { useFeedBlockActions } from '@/hooks/useFeedBlockActions';
import type { FeedBlockToolActions } from '@/hooks/useFeedBlockHandlers';
import { useFeedBlockSelection } from '@/hooks/useFeedBlockSelection';
import { useFeedBlockSheet } from '@/hooks/useFeedBlockSheet';
import { useFeedEditBlockTools } from '@/hooks/useFeedEditBlockTools';
import { useFeedEditPanels } from '@/hooks/useFeedEditPanels';
import { useFeedEditPreview } from '@/hooks/useFeedEditPreview';
import { type FeedEditSession, useFeedEditSession } from '@/hooks/useFeedEditSession';
import type { FeedEditStart } from '@/hooks/useFeedEditStartOn';
import { useFeedEditTopSpace } from '@/hooks/useFeedEditTopSpace';
import { useFeedEditTour } from '@/hooks/useFeedEditTour';
import { FeedEventTitleContext } from '@/hooks/useFeedEventTitleContext';
import { useFeedGraduatesTop } from '@/hooks/useFeedGraduatesTop';
import { useFeedInPlaceLinks } from '@/hooks/useFeedInPlaceLinks';
import { useFeedInvitationAddItems } from '@/hooks/useFeedInvitationAddItems';
import { useFeedModuleBlockPart } from '@/hooks/useFeedModuleBlockPart';
import { useFeedModuleTiles } from '@/hooks/useFeedModuleTiles';
import { useFeedOpening } from '@/hooks/useFeedOpening';
import { useFeedOpeningPreview } from '@/hooks/useFeedOpeningPreview';
import { useEditPageTheme } from '@/hooks/useFeedPageTheme';
import { useFeedPhotoUploads } from '@/hooks/useFeedPhotoUploads';
import { useFeedPricedExtras } from '@/hooks/useFeedPricedExtras';
import { useFeedReadyTexts } from '@/hooks/useFeedReadyTexts';
import { useFeedSectionContent } from '@/hooks/useFeedSectionContent';
import { useFeedSectionName } from '@/hooks/useFeedSectionName';
import { useFeedSectionPreviews } from '@/hooks/useFeedSectionPreviews';
import { useFeedTextColorField } from '@/hooks/useFeedTextColorField';
import { useFeedTextLock } from '@/hooks/useFeedTextLock';
import { useFeedTextPresets } from '@/hooks/useFeedTextPresets';
import { useFeedThemeTarget } from '@/hooks/useFeedThemeTarget';
import { useFeedTop } from '@/hooks/useFeedTop';
import { useFeedUploadedMedia } from '@/hooks/useFeedUploadedMedia';
import { useHeldSlotTones } from '@/hooks/useHeldSlotTones';
import { PhotoUploadsContext } from '@/hooks/usePhotoUploadsContext';
import { useSectionDrag } from '@/hooks/useSectionDrag';
import { useSettingsPreview } from '@/hooks/useSettingsPreview';
import { useUndoShortcuts } from '@/hooks/useUndoShortcuts';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { defaultLookWash } from '@/lib/defaultLook';
import { eventCapabilities } from '@/lib/eventCapabilities';
import { FEED_BANDS_CLASS } from '@/lib/feedColumn';
import { feedBlockControls, feedEditFeatures, type FeedEditScope } from '@/lib/feedEditing';
import type { FeedEditSource } from '@/lib/feedEditSource';
import { feedEventData } from '@/lib/feedEventDetails';
import { coverTakesEditTaps } from '@/lib/feedGraduates';
import { drawsLook } from '@/lib/feedLayout';
import type { FeedMode } from '@/lib/feedMode';
import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import { drawsCard, drawsScheduleCard } from '@/lib/feedSchedule';
import { typesEventText } from '@/lib/feedTextColor';
import { coverFrame } from '@/lib/feedThemeFrame';
import { hasFeedHeightHandle } from '@/lib/feedToolsRoom';
import { feedImageUploader, type ImageUploader, type UploadedImage } from '@/lib/invitation/editorUploads';
import type { MediaResolver } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';
import { themeColors } from '@/lib/invitation/textEditing';
import type { InvitationFontDto } from '@/lib/invitation/uploadedFonts';
import type { SettingsPart } from '@/lib/settingsPreview';
import { cn } from '@/lib/utils';

const MODIFIERS = [restrictToVerticalAxis];

// The pieces a guest sees differently from the host editing.
export type FeedGuestParts = Pick<FeedTopProps, 'cover' | 'rsvp'>;

// What an admin's theme editor shows beside edit mode: the theme's design, over the same store.
export type FeedEditAside = {
    session: FeedEditSession;
    media: MediaResolver;
    uploadImage: ImageUploader;
    remember: (image: Pick<UploadedImage, 'mediaId' | 'url'>) => void;
    fonts?: InvitationFontDto[];
    previewing: boolean;
    isDesktop: boolean;
};

// scope: what may change (useFeedEditMode). guest: for the preview. cancelRef: the Cancel pill, which takes focus as
// edit mode opens. startOn: what edit mode opens on, the cover's settings or the Theme sheet (useFeedEditStartOn).
// Edit mode is the Invitation's (KAN-344): no date row, bar, stories or Feed mode sections, which it doesn't draw.
type FeedEditTopProps = Omit<FeedTopProps, 'view' | 'mode' | 'dateRow' | 'bar' | 'stories' | 'feedSection'> & {
    event: EventDetailResponseDto;
    scope: FeedEditScope;
    guest: FeedGuestParts;
    onDone: () => void;
    cancelRef?: Ref<HTMLButtonElement>;
    startOn?: FeedEditStart | null;
    // Takes the page to Social Feed, once edit mode is left; absent where the event has no switch.
    onSocialFeed?: () => void;
    // A Save my date theme's feed version instead of the event's layout (KAN-280), with scope 'theme'.
    source?: FeedEditSource;
    // Beside the feed, and its button in the top row while not previewing (an admin's theme).
    aside?: (edit: FeedEditAside) => ReactNode;
    rowAction?: ReactNode;
    // Over the first section, before the top row: it scrolls away with the page (a visitor's note and guide button).
    above?: ReactNode;
    // Something the page knows of is open over edit mode: the tour doesn't open by itself until it closes.
    tourWaits?: boolean;
};

// The event's own fields are set on the event: a theme's feed version has none to set.
const NO_EVENT_PARTS: SettingsPart[] = [];
// The top of the feed in edit mode: Save and Cancel over the same frame as the feed, the selected block with its tools,
// Save my date text typed in place, and the editing bar at the screen's bottom (settings, Themes, +, undo, redo). All held
// until Save. Its eye shows it all as guests will see it, without the tools. Always the Invitation (KAN-344).
export function FeedEditTop({
    event,
    scope,
    guest,
    onDone,
    cancelRef,
    startOn = null,
    onSocialFeed,
    source,
    aside,
    rowAction,
    above,
    tourWaits = false,
    graduatesRow,
    cover,
    rsvp,
    endLine,
}: FeedEditTopProps) {
    const t = useTranslations('InvitationEditor');
    const features = feedEditFeatures(scope);
    const { blockName } = useFeedSectionName(event.eventType);
    const preview = useSettingsPreview(event, true, true);
    const links = useFeedInPlaceLinks(!features.eventLinks, preview.openEditor, source?.openPlaces);
    const eventData = useMemo(() => feedEventData(event), [event]);
    // The title typed on the feed, held until Save (KAN-279). Not typed on an admin's theme feed (KAN-280), whose title
    // is the sample event's.
    const session = useFeedEditSession(event, onDone, eventData, features.typesTitle ? preview.labels.title : null, source);
    const { eventText } = session;
    // The saved layout's photos plus the ones the host uploads while editing.
    const uploads = useFeedUploadedMedia(session.media);
    // An unpaid invitation's photo limit; a theme's own images have none.
    const unpaidRoom = useDraftPhotoRoom(event, session.store);
    const room = features.photoLimit ? unpaidRoom : null;
    const uploadImage = useMemo(() => {
        const upload = source?.uploadImage ?? feedImageUploader(event.id);
        return room ? room.limited(upload) : upload;
    }, [event.id, room, source]);
    const sheetUploads = useMemo(() => ({ uploadImage, remember: uploads.remember }), [uploadImage, uploads.remember]);
    const photoSlots = useFeedPhotoUploads({
        eventId: event.id,
        store: session.store,
        remember: uploads.remember,
        sendPhoto: source?.sendPhoto,
        hasRoomIn: room?.hasRoomIn,
        track: source?.track,
    });
    const eye = useFeedEditPreview();
    const openingPreview = useFeedOpeningPreview();
    // The eye's preview, or the opening's: it opens onto the page as guests see it.
    const previewing = eye.previewing || openingPreview.playing;
    const { toggle: togglePreview } = eye;
    // Undo and redo (KAN-329): every edit until Save or Cancel. Not while previewing or saving.
    const historyOn = !previewing && !session.saving;
    const { undo: undoEdit, redo: redoEdit } = session;
    const undo = useCallback(() => {
        if (historyOn) undoEdit();
    }, [historyOn, undoEdit]);
    const redo = useCallback(() => {
        if (historyOn) redoEdit();
    }, [historyOn, redoEdit]);
    useUndoShortcuts(undo, redo);
    const typedGift = source?.giftAccount ?? undefined;
    const moduleBlock = useFeedModuleBlockPart(event, { underTools: !previewing, asGuest: true, typedGift });
    const slotTones = useHeldSlotTones(session.storedLook, session.theme, uploads.media);
    const view = useFeedTop(event, {
        document: session.document,
        theme: session.theme,
        media: uploads.media,
        pageTone: session.pageTone ?? slotTones.content,
        slotTones,
        asGuest: previewing,
        wallTheme: session.wallTheme,
        typedGift,
        ofTheme: features.rsvpPicture,
        links: links.date,
    });
    const { defaultLook } = view;
    useEditPageTheme(event.id, session.wallTheme, session.background, view.backdrop, defaultLook && defaultLookWash(defaultLook));
    // The design on the page: the default look's while there is no theme (KAN-346).
    const design = defaultLook ? view.ctx.theme : session.theme;
    const designMedia = defaultLook ? view.ctx.media : uploads.media;
    const inLook = drawsLook(view, 'invitation');
    const fonts = useInvitationFonts(true);
    const textPresets = useFeedTextPresets(fonts.data, features.textPresets);
    const textLock = useFeedTextLock(event, links.date);
    const sheet = useFeedBlockSheet(
        session.store,
        session.document,
        design,
        designMedia,
        fonts.data,
        features.eventParts ? preview.parts : NO_EVENT_PARTS,
        sheetUploads,
        {
            eventType: event.eventType,
            startOn: startOn === 'cover' ? view.frame.cover.id : null,
            eventId: event.id,
            links: links.date,
            takesGuests: eventCapabilities(event)?.takesGuests ?? true,
            admin: features.adminOptions,
        },
    );
    // A module block has nothing to set: its tool is set on its own page.
    const { hasSettings } = sheet;
    const canSet = useCallback((section: InvitationSection) => !moduleOfBlock(section) && hasSettings(section), [hasSettings]);
    // The block being worked on: it alone has tools, ⚙ opens its settings and + adds after it.
    const selection = useFeedBlockSelection(session.document.sections, {
        startOn: startOn === 'cover' ? view.frame.cover.id : null,
        settingsOf: sheet.section?.id ?? null,
        canSet,
        openSettings: sheet.openFor,
        closeSettings: sheet.close,
    });
    const { selected, selectedId, select } = selection;
    const hostOptions = useMemo(() => ({ rsvpMoves: view.rsvpMoves }), [view.rsvpMoves]);
    const addedLook = useFeedThemeTarget(features.invitationThemes ? session.themeSlug : null);
    const actions = useFeedBlockActions(session.store, session.document, event, hostOptions, selection.selectAdded, addedLook);
    const addingInvitation = actions.adding !== null;
    const sectionPreviews = useFeedSectionPreviews({
        types: actions.addable,
        themeSlug: session.themeSlug,
        document: session.document,
        theme: design,
        media: designMedia,
        eventType: event.eventType,
        enabled: addingInvitation,
        eventDetails: view.ctx.eventDetails,
        eventData,
    });
    const invitationItems = useFeedInvitationAddItems(sectionPreviews, event.eventType);
    const asksPrices = addingInvitation && features.addons;
    const extras = useFeedPricedExtras({
        event,
        source,
        store: session.store,
        document: session.document,
        actions,
        onShown: selection.selectAdded,
        asksPrices,
    });
    const tiles = useFeedModuleTiles(session.document, event, asksPrices, extras.items);
    const panels = useFeedEditPanels(sheet.openFor, sheet.close, actions.openAdd, startOn === 'theme' && features.invitationThemes);
    const opening = useFeedOpening({
        event,
        title: eventText.titleText?.value ?? event.title,
        session,
        view,
        preview: openingPreview,
        inSheet: panels.themeOpen && !session.leaving && !session.saving,
    });
    const readyTexts = useFeedReadyTexts(session.store, sheet.section, design, event.eventType);
    useCloseSheetOnPageTyping(sheet.section !== null, sheet.close);
    const sortableIds = view.frame.middle.map((section) => section.id);
    const drag = useSectionDrag(sortableIds.length, actions.reorder);
    const blockTools = useFeedEditBlockTools({
        eventId: event.id,
        store: session.store,
        document: session.document,
        ctx: view.ctx,
        remember: uploads.remember,
        uploadImage,
        links: links.place,
    });
    // A Graduation event's top: the first graduate's add and the photo tools on each graduate (KAN-306).
    const graduatesTop = useFeedGraduatesTop({
        store: session.store,
        coverId: view.frame.cover.id,
        openSettings: panels.openSettings,
        canvasTools: blockTools.ctx.canvasTools,
    });
    // The theme's frame on the cover (KAN-329): its photo moves and zooms here; its camera opens the event's cover photo.
    const coverTools = {
        ...graduatesTop,
        frame: { edit: session.store.getState().edit, onAddPhoto: features.coverPhoto ? () => preview.openEditor('cover') : undefined },
    };
    // The feed editor's tour (KAN-339): its photos step names the photo tools on the page.
    const feedTour = useFeedEditTour({
        enabled: features.tour,
        waiting: panels.themeOpen || tourWaits,
        sections: view.frame.middle,
        coverFrame: coverFrame(view.frame.cover, view.ctx) !== null,
        look: inLook,
        eventType: event.eventType,
        onDesign: session.themeSlug !== '',
        autosaves: Boolean(source?.autosave),
    });
    const ownColors = useMemo(() => themeColors(design), [design]);
    const content = useFeedSectionContent(sheet.section, view.ctx, ownColors, blockTools);
    const textColor = useFeedTextColorField(session.store, sheet.section, ownColors);
    // The preview hides every tool, so whatever is open closes first.
    const { closeAll } = panels;
    const onPreview = useCallback(() => {
        closeAll();
        togglePreview();
    }, [closeAll, togglePreview]);

    const tools: FeedBlockToolActions = {
        onSelect: select,
        onToggleVisible: actions.toggleVisible,
        onDelete: actions.askDelete,
    };
    // The Invitation | Social Feed switch: picking Social Feed leaves edit mode, asking first with changes.
    const { leaveFor } = session;
    const onMode = useCallback(
        (mode: FeedMode) => {
            if (mode === 'feed' && onSocialFeed) leaveFor(onSocialFeed);
        },
        [leaveFor, onSocialFeed],
    );
    const { ref: columnRef, span } = useElementSpan();
    const { aboveRef, rowRef, boxRef } = useFeedEditTopSpace();
    const { openSettings, openAdd } = panels;
    // The + adds after the selected block, or at the end.
    const addHere = useCallback(() => openAdd(selectedId ? { after: selectedId } : null), [openAdd, selectedId]);
    const settingsId = selected && canSet(selected) ? selected.id : null;
    const openSelected = useCallback(() => settingsId && openSettings(settingsId), [openSettings, settingsId]);

    const wrap = (section: InvitationSection, node: ReactNode, heightHandle?: ReactNode) => (
        <FeedEditBlock
            key={section.id}
            section={section}
            name={blockName(section)}
            controls={feedBlockControls(view.sections, section, hostOptions)}
            actions={tools}
            onCard={drawsCard(section, event)}
            selected={selectedId === section.id}
            uploading={blockTools.uploadingId === section.id}
            heightHandle={heightHandle}
        >
            {node}
        </FeedEditBlock>
    );
    const base = inLook ? feedLookParts(view) : PLAIN_PARTS;
    const editParts: FeedTopParts = {
        // The feed's own blocks are set on the event, not typed here: their content takes no taps, but for the empty schedule's
        // button to its editor (leaving with changes asks first) and a Graduation event's graduates on the cover.
        block: (section, content, line) => {
            const takesTaps = drawsScheduleCard(section, event) || coverTakesEditTaps(section, event.eventType) || typesEventText(section);
            const block = base.block(section, <div inert={!takesTaps}>{content}</div>, line);
            return wrap(section, block);
        },
        cover: base.cover,
        native: base.native,
        // Feed mode's sections: never drawn on the Invitation.
        feed: base.feed,
        // Save my date blocks read the text editor's drawing from inside InlineTextEditing, so their text is typed in place.
        // Each has a height bar on its bottom edge (KAN-340).
        invitation: (section, line) =>
            inLook
                ? wrap(
                      section,
                      <FeedEditInvitationSection
                          section={section}
                          index={view.sections.indexOf(section)}
                          ctx={blockTools.ctx}
                          endLine={line && <FeedNative>{line}</FeedNative>}
                      />,
                      hasFeedHeightHandle(section) && <FeedSectionHeightHandle section={section} edit={session.store.getState().edit} />,
                  )
                : wrap(section, base.invitation(section, line)),
    };

    // A placeholder starts 12 px down: the rest is room for its tools (FEED_TOOLS_ROOM).
    const placeholder = (name: string) => (
        <div className="pt-15">
            <FeedBlockPlaceholder name={name} />
        </div>
    );

    // An admin's theme feed has no event to ask for, so it shows the form as guests would see it. The form's own space
    // plus this makes the room for the tools (FEED_TOOLS_ROOM).
    const rsvpForm = rsvp ?? (features.rsvpPicture && <LazyInvitationRsvpPicture event={event} />);
    const rsvpBlock = rsvpForm ? <div className="pt-4">{rsvpForm}</div> : placeholder(t('sectionNames.feedRsvp'));

    const guestPieces: Partial<FeedTopProps> = { ...guest, coverTools: undefined };

    const frame = (
        <FeedEventTitleContext.Provider value={features.typesTitle ? { text: eventText.titleText, editable: !previewing } : null}>
            <FeedTopFrame
                view={view}
                mode="invitation"
                graduatesRow={graduatesRow}
                parts={previewing ? feedPreviewParts(base) : editParts}
                cover={cover}
                stories={null}
                coverTools={coverTools}
                rsvp={rsvpBlock}
                moduleBlock={moduleBlock}
                // Its link would leave edit mode, so it takes no taps.
                endLine={endLine && <div inert>{endLine}</div>}
                {...(previewing ? guestPieces : undefined)}
            />
        </FeedEventTitleContext.Provider>
    );

    return (
        <PhotoUploadsContext.Provider value={photoSlots}>
            <InlineTextEditing
                store={session.store}
                document={session.document}
                theme={design}
                uploadedFonts={fonts.data}
                variant="feed"
                event={textLock.event}
                fieldLinks={textLock.fieldLinks}
                eventType={event.eventType}
                presets={textPresets.presets}
                paused={previewing}
            >
                {/* The uploaded fonts the Style presets name */}
                {textPresets.fontFaces && <style>{textPresets.fontFaces}</style>}

                <div ref={columnRef} aria-hidden="true" />
                {/* Above the row */}
                {above && (
                    <div ref={aboveRef} className="pointer-events-none relative z-10 flow-root *:pointer-events-auto">
                        {above}
                    </div>
                )}
                {/* Save, Cancel, tour, preview and the switch */}
                <FeedEditRow
                    ref={rowRef}
                    saving={session.saving}
                    failed={session.failed}
                    photoLimit={session.photoLimit}
                    previewing={previewing}
                    onPreview={onPreview}
                    onCancel={session.cancel}
                    onSave={session.save}
                    onTour={feedTour.start}
                    modeSwitch={onSocialFeed && <FeedModeSwitch mode="invitation" onSelect={onMode} />}
                    // Publish stays in the preview: there is no Save beside it to end on.
                    action={(!previewing || Boolean(source?.autosave)) && rowAction}
                    autosave={source?.autosave}
                    cancelRef={cancelRef}
                />

                {/* Blocks */}
                <DndContext
                    sensors={drag.sensors}
                    collisionDetection={closestCenter}
                    modifiers={MODIFIERS}
                    accessibility={drag.accessibility}
                    onDragEnd={drag.onDragEnd}
                >
                    <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
                        {/* Its own stacking context: the tools stay under the feed's sticky header. The first section's
                            background starts at the top, behind the buttons (owner, 2026-12-31); its content stays under them. */}
                        <div ref={boxRef} className={cn('isolate -mt-(--feed-edit-top)', view.ctx.themeLook && FEED_BANDS_CLASS)}>
                            {inLook ? (
                                <FeedLook ctx={view.ctx} lang={view.lang} fontFaces={view.fontFaces}>
                                    {frame}
                                </FeedLook>
                            ) : (
                                frame
                            )}
                        </div>
                    </SortableContext>
                </DndContext>

                {/* Editing bar, and undo and redo above the keyboard while typing */}
                {!previewing && (
                    <>
                        <FeedEditBar
                            span={span}
                            onSettings={settingsId ? openSelected : null}
                            onThemes={features.invitationThemes ? panels.openTheme : undefined}
                            onAdd={actions.showAdd ? addHere : null}
                            onUndo={session.canUndo ? undo : null}
                            onRedo={session.canRedo ? redo : null}
                            disabled={session.saving}
                        />
                        <FeedEditHistory canUndo={session.canUndo} canRedo={session.canRedo} onUndo={undo} onRedo={redo} disabled={session.saving} />
                    </>
                )}

                {/* Theme's design */}
                {aside?.({
                    session,
                    media: uploads.media,
                    uploadImage,
                    remember: uploads.remember,
                    fonts: fonts.data,
                    previewing,
                    isDesktop: preview.isDesktop,
                })}

                {/* Tour */}
                <FeedEditTour tour={feedTour.tour} photoTools={feedTour.photoTools} extras={feedTour.extras} />

                {/* Block settings */}
                <FeedBlockSheet
                    title={sheet.section ? blockName(sheet.section) : ''}
                    open={sheet.section !== null}
                    scope={sheet.scope}
                    groups={sheet.groups}
                    parts={sheet.parts}
                    partLabels={preview.labels}
                    isDesktop={preview.isDesktop}
                    besidePanel={Boolean(aside)}
                    membersOnly={sheet.membersOnly}
                    onMembersOnly={sheet.setMembersOnly}
                    promptText={sheet.promptText}
                    onPromptText={sheet.setPromptText}
                    pinned={sheet.pinned}
                    pinnedUploading={sheet.pinnedUploading}
                    pinnedProblem={sheet.pinnedProblem}
                    media={uploads.media}
                    content={content}
                    textColor={textColor}
                    readyTexts={readyTexts}
                    onAddPinned={sheet.addPinned}
                    onRemovePinned={sheet.removePinned}
                    onMovePinned={sheet.movePinned}
                    onOpenPart={preview.openEditor}
                    onClose={sheet.close}
                />
                <SettingsPartEditor
                    event={event}
                    part={preview.openPart}
                    label={preview.openPart ? preview.labels[preview.openPart] : ''}
                    isDesktop={false}
                    canUploadCover={preview.canUploadCover}
                    onCloseAction={preview.closeEditor}
                    writer={source?.event}
                />

                {/* Theme: steps aside while its opening plays */}
                {features.invitationThemes && (
                    <FeedEditThemeSheet
                        event={event}
                        session={session}
                        wallThemes={features.wallThemes}
                        opening={opening.choices}
                        open={panels.themeOpen && !openingPreview.playing}
                        isDesktop={preview.isDesktop}
                        onClose={panels.closeTheme}
                    />
                )}

                {/* The opening, as a guest sees it */}
                <FeedEditOpening
                    shown={opening.shown}
                    words={opening.words}
                    lang={view.lang}
                    fontFaces={view.fontFaces}
                    onEnd={openingPreview.stop}
                />

                {/* Add section */}
                <FeedAddSectionSheet
                    kind="invitation"
                    open={addingInvitation}
                    items={invitationItems}
                    tiles={
                        tiles.length > 0 && (
                            <FeedPremiumTiles tiles={tiles} eventId={event.id} eventType={event.eventType} onAdd={actions.addModule} />
                        )
                    }
                    extras={extras}
                    onAdd={actions.add}
                    elementKinds={actions.elementKinds}
                    onAddElement={actions.addElement}
                    finalFocus={actions.addFinalFocus}
                    onClose={actions.closeAdd}
                />

                {/* Delete */}
                <DeleteSectionDialog
                    open={actions.remove.isOpen}
                    sectionName={actions.remove.section ? blockName(actions.remove.section) : ''}
                    onDelete={actions.remove.confirm}
                    onCancel={actions.remove.cancel}
                    finalFocus={actions.remove.finalFocus}
                />

                {/* Leave with changes */}
                <EditorLeaveDialog open={session.leaving} onLeave={session.leave} onStay={session.stay} />

                {/* Saved elsewhere */}
                <EditorConflictDialog
                    open={session.conflict}
                    isReloading={session.reloading}
                    onReload={session.reload}
                    subject={features.adminOptions ? 'theme' : 'invitation'}
                />
            </InlineTextEditing>
        </PhotoUploadsContext.Provider>
    );
}
