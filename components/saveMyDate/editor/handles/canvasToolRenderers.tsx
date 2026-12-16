import { ArtSizeHandle } from '@/components/saveMyDate/editor/handles/ArtSizeHandle';
import { ColumnBreakTools, CustomItemTools } from '@/components/saveMyDate/editor/handles/CustomSectionTools';
import { DecorationPicker } from '@/components/saveMyDate/editor/handles/DecorationPicker';
import { DecorationSizeHandle } from '@/components/saveMyDate/editor/handles/DecorationSizeHandle';
import { ElementSizeHandle } from '@/components/saveMyDate/editor/handles/ElementSizeHandle';
import { SpacerTools } from '@/components/saveMyDate/editor/handles/SpacerTools';
import { FramePhotoTools } from '@/components/saveMyDate/editor/photos/FramePhotoTools';
import { type FrameChoice, FrameSettingsTool } from '@/components/saveMyDate/editor/photos/FrameSettingsTool';
import { GalleryEmptyTool } from '@/components/saveMyDate/editor/photos/gallery/GalleryEmptyTool';
import { PhotoBandMoveTool } from '@/components/saveMyDate/editor/photos/PhotoBandMoveTool';
import { PhotoSlotTool } from '@/components/saveMyDate/editor/photos/PhotoSlotTool';
import { ContactLinkTool } from '@/components/saveMyDate/editor/popup/ContactLinkTool';
import { LinkButtonTool } from '@/components/saveMyDate/editor/popup/LinkButtonTool';
import { LinkElementTool } from '@/components/saveMyDate/editor/popup/LinkElementTool';
import { isSizedElement } from '@/lib/invitation/canvasHandles';
import type { CanvasTools } from '@/lib/invitation/canvasTools';
import type { InvitationEditorState, InvitationEditorStore } from '@/lib/invitation/editorStore';
import type { EventFieldLinks } from '@/lib/invitation/eventData';
import { type InvitationEventData, placeFieldLock } from '@/lib/invitation/eventLinks';
import type { EditorMode } from '@/lib/invitation/sectionRules';

type CanvasToolOptions = {
    // The cameras need the editor's uploads.
    withPhotos?: boolean;
    // The theme's frames, for the admin's frame list.
    frames?: readonly FrameChoice[];
    // An admin's theme editor: its store holds the theme, for the element slots and the art sizes.
    store?: InvitationEditorStore;
    // The host's event and its pages: a place the event fills is locked in the link popup.
    event?: InvitationEventData | null;
    fieldLinks?: EventFieldLinks | null;
};

// What the renderer draws for the editor inside the invitation, as in the old editor:
// spacers, photo frames, moving and zooming photos, the photo cameras and an empty gallery for everyone;
// images, decorations, frame choices and the custom section arrows for admins; in an admin's theme
// editor, the element slots and the art sizes too.
export function canvasToolRenderers(
    mode: EditorMode,
    edit: InvitationEditorState['edit'],
    { withPhotos = false, frames = [], store, event = null, fieldLinks = null }: CanvasToolOptions = {},
): CanvasTools {
    const isAdmin = mode === 'admin';
    const themeStore = isAdmin && store?.getState().theme ? store : undefined;
    return {
        savedHeights: true,
        element: (element) => {
            if (!isSizedElement(element) || (element.kind === 'image' && !isAdmin)) return null;
            if (element.kind === 'spacer') return <SpacerTools element={element} edit={edit} />;
            return <ElementSizeHandle element={element} edit={edit} />;
        },
        photo: withPhotos ? (slot, hasPhoto) => <PhotoSlotTool slot={slot} hasPhoto={hasPhoto} /> : undefined,
        gallery: withPhotos ? (sectionId, images) => <GalleryEmptyTool sectionId={sectionId} images={images} edit={edit} /> : undefined,
        contactLink: (target, icon) => (
            <ContactLinkTool target={target} edit={edit}>
                {icon}
            </ContactLinkTool>
        ),
        linkButton: (target, className) => (
            <LinkButtonTool
                target={target}
                edit={edit}
                className={className}
                lock={target.kind === 'place' ? placeFieldLock(target.field, event) : null}
                fieldLinks={fieldLinks}
            />
        ),
        linkElement: (element) => <LinkElementTool element={element} edit={edit} />,
        framePhoto: (element) => <FramePhotoTools element={element} edit={edit} />,
        frameSettings: isAdmin ? (element) => <FrameSettingsTool element={element} frames={frames} edit={edit} /> : undefined,
        photoBand: (sectionId, imageY) => <PhotoBandMoveTool sectionId={sectionId} imageY={imageY} edit={edit} />,
        decoration: isAdmin
            ? (sectionId, decoration) => <DecorationSizeHandle sectionId={sectionId} width={decoration.width} edit={edit} />
            : undefined,
        decorationSlot: themeStore
            ? (sectionId, decoration) => <DecorationPicker store={themeStore} sectionId={sectionId} decoration={decoration} />
            : undefined,
        art: themeStore ? (slot, scale) => <ArtSizeHandle store={themeStore} slot={slot} scale={scale} /> : undefined,
        customItem: isAdmin
            ? (sectionId, elements, item, content) => (
                  <CustomItemTools sectionId={sectionId} elements={elements} itemId={item.id} edit={edit}>
                      {content}
                  </CustomItemTools>
              )
            : undefined,
        columnBreak: isAdmin
            ? (sectionId, elements, breakId) => <ColumnBreakTools sectionId={sectionId} elements={elements} breakId={breakId} edit={edit} />
            : undefined,
    };
}
