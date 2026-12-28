'use client';

import { useCallback, useMemo, useState } from 'react';

import { useFeedPinnedEdits } from '@/hooks/useFeedPinnedEdits';
import type { SettingsEdit } from '@/hooks/useSectionSettings';
import type { SettingsScope } from '@/hooks/useSectionSettingsPanel';
import type { EventTypeConvention } from '@/lib/api/types';
import { feedBlockGroups, feedBlockParts } from '@/lib/feedEditing';
import { canBeMembersOnly, setFeedBlockMembersOnly } from '@/lib/feedMembersOnly';
import { pinnedPhotos } from '@/lib/feedPinned';
import { canHaveBackground } from '@/lib/feedSectionBackground';
import { setFeedPromptText } from '@/lib/feedSections';
import { takesFeedTextColor } from '@/lib/feedTextColor';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import type { ImageUploader, UploadedImage } from '@/lib/invitation/editorUploads';
import { eventFieldLinks } from '@/lib/invitation/eventData';
import type { MediaResolver } from '@/lib/invitation/render';
import { type InvitationSection, isSaveMyDateSectionType } from '@/lib/invitation/sections';
import { groupsOfKind, settingMergeKey, settingsGroups } from '@/lib/invitation/sectionSettings';
import { fontOptions } from '@/lib/invitation/textEditing';
import type { ThemeDesign } from '@/lib/invitation/theme';
import type { InvitationFontDto } from '@/lib/invitation/uploadedFonts';
import type { SettingsPart } from '@/lib/settingsPreview';

// Photos upload to the feed (plan 7b's uploader); each one is remembered so it shows before the next read signs it.
export type FeedSheetUploads = { uploadImage: ImageUploader; remember: (image: Pick<UploadedImage, 'mediaId' | 'url'>) => void };

// eventType: a Graduation event's cover holds the graduates (KAN-306). startOn: the block open as edit mode starts
// (the empty top's add, outside edit mode, starts it on the cover). eventId: where a schedule's lock note sends the host
// (KAN-326). takesGuests: false where nobody can join, so no block is offered as members only. admin: a theme's feed,
// whose Save my date sections also have what only a theme sets: their effect, their transition and the fonts of their style.
// hasOwnLook: a design made of files draws the section (KAN-363), so there is no look of it to choose.
export type FeedSheetOptions = {
    eventType?: EventTypeConvention | null;
    startOn?: string | null;
    eventId?: string | null;
    takesGuests?: boolean;
    admin?: boolean;
    hasOwnLook?: (section: InvitationSection) => boolean;
};

// The block whose pencil is open: its event parts (saved on the event at once) and its style
// groups (saved with the layout). It closes by itself when the block goes away or has nothing to set.
export function useFeedBlockSheet(
    store: InvitationEditorStore,
    document: InvitationDocument,
    theme: ThemeDesign,
    media: MediaResolver,
    uploadedFonts: InvitationFontDto[] | undefined,
    eventParts: SettingsPart[],
    { uploadImage, remember }: FeedSheetUploads,
    { eventType = null, startOn = null, eventId = null, takesGuests = true, admin = false, hasOwnLook }: FeedSheetOptions = {},
) {
    const [openId, setOpenId] = useState<string | null>(startOn);
    // One item of the block's list to open with it: the graduate the top just added.
    const [openItemId, setOpenItemId] = useState<string | null>(null);
    const groupsOf = useCallback(
        (section: InvitationSection) => {
            const mode = admin && isSaveMyDateSectionType(section.type) ? 'admin' : 'host';
            const groups = feedBlockGroups(section, settingsGroups(section, mode, theme), eventType);
            return hasOwnLook?.(section) ? groupsOfKind(groups, 'inputs') : groups;
        },
        [admin, eventType, hasOwnLook, theme],
    );
    const partsOf = useCallback((section: InvitationSection) => feedBlockParts(section.type, eventParts), [eventParts]);
    // A block already members only keeps the setting, so the host can turn it off.
    const offersMembersOnly = useCallback(
        (section: InvitationSection) => canBeMembersOnly(section) && (takesGuests || Boolean(section.membersOnly)),
        [takesGuests],
    );
    // A block with no style or event field still opens for its members-only setting, the photo prompt for its line and
    // Pinned photos for its photos; a Save my date section for its photo, text colour and background; a feed block with text for
    // its text colour (KAN-279).
    const hasSettings = useCallback(
        (section: InvitationSection) =>
            groupsOf(section).length > 0 ||
            partsOf(section).length > 0 ||
            offersMembersOnly(section) ||
            canHaveBackground(section) ||
            section.type === 'feedPrompt' ||
            section.type === 'feedPinned' ||
            takesFeedTextColor(section.type),
        [groupsOf, offersMembersOnly, partsOf],
    );

    const found = useMemo(() => document.sections.find((section) => section.id === openId) ?? null, [document.sections, openId]);
    const section = found && hasSettings(found) ? found : null;
    const groups = useMemo(() => (section ? groupsOf(section) : []), [groupsOf, section]);
    const parts = useMemo(() => (section ? partsOf(section) : []), [partsOf, section]);
    const fonts = useMemo(() => fontOptions(document, theme, uploadedFonts), [document, theme, uploadedFonts]);

    const edit = useCallback<SettingsEdit>(
        (recipe, field) => {
            if (openId) store.getState().edit(recipe, field ? settingMergeKey(openId, field) : undefined);
        },
        [openId, store],
    );

    const upload = useCallback<ImageUploader>(
        async (file) => {
            const image = await uploadImage(file);
            remember(image);
            return image;
        },
        [remember, uploadImage],
    );
    const addUploaded = useCallback((mediaId: string, url: string) => remember({ mediaId, url }), [remember]);
    const fieldLinks = useMemo(() => (eventId ? eventFieldLinks(eventId) : null), [eventId]);

    const scope = useMemo<SettingsScope | null>(
        () =>
            section
                ? {
                      section,
                      edit,
                      mode: admin ? 'admin' : 'host',
                      isAdmin: admin,
                      theme,
                      media,
                      fonts,
                      uploadImage: upload,
                      addUploaded,
                      event: null,
                      eventSamples: null,
                      eventFieldLinks: fieldLinks,
                      openItemId,
                  }
                : null,
        [addUploaded, admin, edit, fieldLinks, fonts, media, openItemId, section, theme, upload],
    );

    // null: this block can't be members only.
    const membersOnly = section && offersMembersOnly(section) ? Boolean(section.membersOnly) : null;
    const setMembersOnly = useCallback(
        (value: boolean) => {
            if (openId) store.getState().edit(setFeedBlockMembersOnly(openId, value));
        },
        [openId, store],
    );

    // The photo prompt's line. Null on every other block.
    const promptText = section?.type === 'feedPrompt' ? section.data.text : null;
    const setPromptText = useCallback(
        (text: string) => {
            if (openId) store.getState().edit(setFeedPromptText(openId, text), settingMergeKey(openId, 'text'));
        },
        [openId, store],
    );

    // Pinned photos' list and its edits. Null on every other block.
    const pinned = section?.type === 'feedPinned' ? pinnedPhotos(section) : null;
    const pinnedEdits = useFeedPinnedEdits(store, openId, upload);

    const openFor = useCallback((id: string, itemId: string | null = null) => {
        setOpenId(id);
        setOpenItemId(itemId);
    }, []);
    const close = useCallback(() => setOpenId(null), []);

    return {
        section,
        groups,
        parts,
        scope,
        hasSettings,
        groupsOf,
        membersOnly,
        setMembersOnly,
        promptText,
        setPromptText,
        pinned,
        pinnedUploading: pinnedEdits.uploading,
        pinnedProblem: pinnedEdits.problem,
        addPinned: pinnedEdits.add,
        removePinned: pinnedEdits.remove,
        movePinned: pinnedEdits.move,
        openFor,
        close,
    };
}

export type FeedBlockSheetState = ReturnType<typeof useFeedBlockSheet>;
