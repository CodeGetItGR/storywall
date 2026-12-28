'use client';

import { useLocale } from 'next-intl';
import { useCallback, useMemo } from 'react';

import { useInvitationFonts } from '@/hooks/useAdminInvitationThemes';
import { useFeedBlockIsEmpty } from '@/hooks/useFeedBlockIsEmpty';
import { useFeedLayout } from '@/hooks/useFeedLayout';
import type { TypedGiftAccount } from '@/hooks/useInvitationGift';
import { useInvitationTypographyPresets } from '@/hooks/useInvitationTypographyPresets';
import { useMinuteClock } from '@/hooks/useMinuteClock';
import { useReadyInvitation } from '@/hooks/useReadyInvitation';
import { useScheduleNote } from '@/hooks/useScheduleNote';
import { useThemeSlotTones } from '@/hooks/useThemeSlotTones';
import type { EventDetailResponseDto, EventThemeDto, FeedLayoutDto } from '@/lib/api/types';
import { type DefaultLook, defaultLookFor } from '@/lib/defaultLook';
import { designPageColor, hasDesignGame, type SavedDesign } from '@/lib/designs/savedDesign';
import { isEventEnded, isModuleAvailable } from '@/lib/eventLifecycle';
import { feedEditFrame } from '@/lib/feedEditing';
import { feedEventData, type FeedEventDetails, feedEventDetails, withEventDetails, withEventValues } from '@/lib/feedEventDetails';
import { withGraduates } from '@/lib/feedGraduates';
import { type FeedFrame, feedFrame, usesInvitationLook, WALL_THEME_ID, withoutSaveMyDateSections } from '@/lib/feedLayout';
import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import { feedBackdropSurface, type FeedPageBackdrop, feedPageBackdrop, plainPageBackdrop } from '@/lib/feedPageBackdrop';
import { drawsScheduleCard, scheduleIsOver } from '@/lib/feedSchedule';
import { withoutFramedPhotos } from '@/lib/feedThemeFrame';
import { defaultThemeLook, designThemeLook, feedThemeLook, hasThemeDesign } from '@/lib/feedThemeLook';
import type { InvitationDocument } from '@/lib/invitation/document';
import { eventFieldLinks } from '@/lib/invitation/eventData';
import { isSessionlessProgram } from '@/lib/invitation/eventLinks';
import { isEmptyForGuests } from '@/lib/invitation/gallery';
import { hostTypographyTheme } from '@/lib/invitation/hostTypography';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import type { PhotoTone } from '@/lib/invitation/photoContrast';
import { buildRenderContext, type MediaResolver, onPageBackdrop, type RenderContext, type SlotTones } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { ThemeDesign } from '@/lib/invitation/theme';
import type { TypographyPresetOption } from '@/lib/invitation/themeEditing';
import { uploadedFontFaceCss } from '@/lib/invitation/uploadedFonts';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';
import { useIsHost } from '@/providers/EventProvider';
import { useFeedEditorEnabled } from '@/providers/FeedEditorFlagProvider';

const NO_PAIRINGS: TypographyPresetOption[] = [];

export type FeedTopView = {
    // The invitation root is on (a Save my date theme, block or style).
    look: boolean;
    lang: string;
    fontFaces: string;
    ctx: RenderContext;
    // Social Feed's: the page's own background, never the theme's bands (the same as ctx where they aren't drawn).
    pageCtx: RenderContext;
    themeId: string;
    // Every section, for each one's position (the shell's background alternates by it).
    sections: InvitationSection[];
    // The middle holds only blocks that draw something.
    frame: FeedFrame;
    // Something shows between the cover and RSVP.
    drawsMiddle: boolean;
    // With Save my date, RSVP is one of the host's blocks (spec item 17).
    rsvpMoves: boolean;
    // The feed's own background colour (overrides.backgroundColor), as picked; null without one.
    pageBackground: string | null;
    // A Save my date theme's background, drawn behind the whole page (null on the wall theme, or under the
    // host's own background colour).
    backdrop: FeedPageBackdrop | null;
    // What a new event's invitation draws while the host has picked no theme (KAN-346): ctx is built from it. Only the
    // Invitation has it, never Social Feed (see drawsLook in lib/feedLayout.ts).
    defaultLook: DefaultLook | null;
    // The theme is a design made of files (KAN-363), and what drawing it takes besides. The Invitation is drawn with it
    // (FeedDesignTop); Social Feed keeps the app's own look, in the design's colours and fonts. Null on every other theme.
    design: FeedTopDesign | null;
    // The event has an invitation and its saved layout isn't here yet: until then the app's own look stands in for it. Not
    // so once reading it has failed.
    isLoading: boolean;
};

export type FeedTopDesign = SavedDesign & {
    event: EventDetailResponseDto;
    // Hosts are told what is missing where guests see nothing.
    asHost: boolean;
    signedOut: boolean;
    // Drawn for a look at it: in edit mode, a theme's preview or the wizard.
    isPreview: boolean;
    // The gift account as typed in the setup guide, in place of the saved one.
    typedGift?: TypedGiftAccount;
};

// What edit mode draws: the document being edited and the theme it shows (a held pick included). asGuest: only the
// blocks guests will see. wallTheme: the app's own theme edit mode shows, when it isn't the event's (a held pick).
// typedGift: the gift account as typed in the setup guide.
export type FeedTopEditing = {
    document: InvitationDocument;
    theme: ThemeDesign;
    media: MediaResolver;
    pageTone?: PhotoTone | null;
    slotTones?: SlotTones | null;
    asGuest?: boolean;
    wallTheme?: EventThemeDto | null;
    typedGift?: TypedGiftAccount;
    // The theme it shows is a design made of files.
    design?: SavedDesign | null;
};

// Everything the top of the feed draws, from the saved layout or the default one. While editing,
// it draws the edit session: every block, hidden ones too (unless it previews as a guest), in the held theme. Without Save my date its sections
// stay saved but don't draw, in edit mode too, and edit mode changes only the feed sections: the rest draws as on the feed.
// given: the signed-out page's layout from the public read (KAN-246), drawn in place of the member read. signedOut: false for
// a layout given to a member's page (stories).
export function useFeedTop(
    event: EventDetailResponseDto,
    editing?: FeedTopEditing,
    given?: FeedLayoutDto | null,
    signedOut = given !== undefined,
): FeedTopView {
    const enabled = useFeedEditorEnabled();
    const locale = useLocale();
    // Edit mode draws its own copy, so the saved layout isn't read (an admin's theme feed has no event to read it for, KAN-280).
    const layout = useFeedLayout(event, { enabled: enabled && editing === undefined, given });
    const saveMyDate = isModuleAvailable(event.modules, SAVE_MY_DATE_MODULE_KEY);
    const isHost = useIsHost();
    const isEditing = editing !== undefined && !editing.asGuest;
    const whole = editing?.document ?? layout.document;
    // Date, Countdown and Places read the event (KAN-293); a schedule's rows are its sessions (KAN-326).
    const eventData = useMemo(() => feedEventData(event), [event]);
    const details = useMemo(() => feedEventDetails(eventData), [eventData]);
    const document = useMemo(
        // A saved framed photo section is left out: the theme's frame is on the cover now (KAN-329).
        () => (saveMyDate ? withEventValues(withoutFramedPhotos(whole), eventData) : withoutSaveMyDateSections(whole)),
        [saveMyDate, whole, eventData],
    );
    const design = editing?.theme ?? layout.theme;
    const uploaded = (saveMyDate && document.themeId !== WALL_THEME_ID && (editing ? editing.design : layout.design)) || null;
    const pageColor = uploaded && (designPageColor(uploaded) ?? design.colors.secondary);
    const hasGame = uploaded !== null && hasDesignGame(uploaded);
    // The host's font pairing (KAN-338): on a Save my date design, its fonts are the theme's. Read only when one is picked.
    const pairing = saveMyDate && document.themeId !== WALL_THEME_ID ? document.overrides.typographyPresetId : undefined;
    const pairings = useInvitationTypographyPresets(event.eventType, { enabled: enabled && Boolean(pairing) });
    const pairingList = pairings.data ?? NO_PAIRINGS;
    const theme = useMemo(() => (pairing ? hostTypographyTheme(document, design, pairingList) : design), [pairing, document, design, pairingList]);
    const media = editing?.media ?? layout.media;
    const pageTone = editing ? (editing.pageTone ?? null) : layout.pageTone;
    const slotTones = editing ? editing.slotTones : layout.slotTones;
    const look = usesInvitationLook(document);
    // The font files list is public (the published invitation reads it too).
    const fonts = useInvitationFonts(enabled && look);
    const ended = isEventEnded(event);
    // Hosts get the card of a schedule with no sessions, and a Save my date schedule's saved rows with a note under them
    // (KAN-326); guests, and the host previewing as one, no block at all.
    const asHost = isHost && !editing?.asGuest;
    const scheduleNote = useScheduleNote(asHost ? eventData : null, eventFieldLinks(event.id).schedule);
    // With Save my date, RSVP is one of the host's blocks (spec item 17). Read as useFeedMode does, flag included.
    const rsvpMoves = enabled && saveMyDate;
    // A schedule whose last session is over leaves the page (edit mode keeps it). Null until the browser has the time.
    const now = useMinuteClock();

    // Edit mode draws every block; everyone else, only those with something in them.
    const isEmptyBlock = useFeedBlockIsEmpty(event, {
        enabled: saveMyDate && !isEditing,
        signedOut,
        preview: editing !== undefined,
        typedGift: editing?.typedGift,
    });

    // Behind a design made of files is its own page colour. A host picks no colours on one, and one picked before it stays unseen.
    const { backgroundColor = null } = document.overrides;
    const backdrop = useMemo(
        () => (pageColor ? plainPageBackdrop(pageColor) : feedPageBackdrop(document, theme, media, pageTone)),
        [pageColor, document, theme, media, pageTone],
    );

    // The finished look (docs/superpowers/specs/2026-12-22-finished-look-design.md): a new event's invitation reads as ready,
    // and on a Save my date theme each section draws the theme's own background instead of the page's. An older event's
    // does the second too, once its host picks a theme.
    const invitation = useReadyInvitation(event, asHost && editing === undefined);
    const themed = (invitation.ready || (saveMyDate && hasThemeDesign(document))) && backdrop !== null;
    const tones = useThemeSlotTones(theme, media, themed, pageTone, slotTones);

    // Without a theme, a look of its own for the kind of event (KAN-346).
    const defaultLook = defaultLookFor(event, document, editing?.wallTheme);
    const lookPlain = useMemo(
        () => defaultLook && buildRenderContext(document, defaultLook.theme, (mediaId) => defaultLook.media(mediaId) ?? media(mediaId)),
        [document, defaultLook, media],
    );

    const plain = useMemo(() => buildRenderContext(document, theme, media), [document, theme, media]);
    // What the feed adds to a render context, whatever design it draws with.
    const onFeed = useCallback(
        (base: RenderContext, shown: FeedEventDetails) => {
            // The Graduates cards read the cover's list (KAN-306); in edit mode, the draft's.
            const cover = document.sections.find((section) => section.type === 'feedCover');
            return withGraduates(
                withEventDetails(
                    {
                        ...base,
                        labels: INVITATION_LABELS[locale === 'en' ? 'en' : 'el'],
                        ownBackgrounds: true,
                        centerText: true,
                        // Guests see a block at the height the host gave it (KAN-340).
                        savedHeights: true,
                        scheduleNote,
                        ...invitation.ctx,
                    },
                    shown,
                ),
                cover,
            );
        },
        [document, locale, scheduleNote, invitation],
    );
    const pageCtx = useMemo(
        () => onFeed(backdrop ? onPageBackdrop(plain, feedBackdropSurface(backdrop)) : plain, details),
        [onFeed, plain, backdrop, details],
    );

    const frame = useMemo(() => {
        const edited = isEditing ? feedEditFrame(document, { rsvpMoves }) : null;
        // Edit mode draws everything on Save my date.
        if (edited && saveMyDate) return edited;
        const split = feedFrame(document, { ended, rsvpMoves });
        const over = (section: InvitationSection) => now !== null && scheduleIsOver(section, event, new Date(now));
        // A schedule with no sessions draws only the hosts' card, and only until the event; one that is over, nothing.
        const drawsSchedule = (section: InvitationSection) => ((asHost && !ended) || !drawsScheduleCard(section, event)) && !over(section);
        const draws = (section: InvitationSection) => {
            if (isEmptyBlock(section)) return false;
            if (section.type === 'feedRsvp') return true;
            // Only a design made of files can draw one.
            if (section.type === 'game') return hasGame;
            // A schedule shows guests nothing until the event has a session (KAN-326); the host sees its saved rows.
            if (!asHost && isSessionlessProgram(section, eventData)) return false;
            // A module block draws only while the event has the module.
            const key = moduleOfBlock(section);
            if (key) return isModuleAvailable(event.modules, key) && drawsSchedule(section);
            return !isEmptyForGuests(section, pageCtx);
        };
        return { ...split, middle: split.middle.filter(draws), feed: edited?.feed ?? split.feed.filter(drawsSchedule) };
    }, [isEditing, saveMyDate, document, ended, rsvpMoves, event, eventData, asHost, pageCtx, now, isEmptyBlock, hasGame]);

    const ctx = useMemo(() => {
        // Its place pictures are for every kind of event.
        if (lookPlain) return { ...onFeed(lookPlain, feedEventDetails(eventData, true)), ...defaultThemeLook(lookPlain, document, frame) };
        if (pageColor) return { ...pageCtx, ...designThemeLook(pageColor) };
        return themed ? { ...pageCtx, ...feedThemeLook(plain, document, frame, tones) } : pageCtx;
    }, [lookPlain, onFeed, eventData, pageColor, themed, pageCtx, plain, document, frame, tones]);

    return {
        look,
        lang: locale,
        fontFaces: look ? uploadedFontFaceCss(fonts.data ?? [], [document, theme]) : '',
        ctx,
        pageCtx,
        themeId: document.themeId,
        sections: document.sections,
        frame,
        drawsMiddle: frame.middle.length > 0,
        rsvpMoves,
        pageBackground: uploaded ? null : backgroundColor,
        backdrop,
        defaultLook,
        design: uploaded && { ...uploaded, event, asHost, signedOut, isPreview: editing !== undefined, typedGift: editing?.typedGift },
        isLoading: saveMyDate && layout.isLoading,
    };
}
