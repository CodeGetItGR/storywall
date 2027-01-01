import { FeedFieldPhotoTools, FeedFrameCamera, FeedFramePhotoTools } from '@/components/feed/edit/FeedFramePhotoTools';
import { FeedPersonPhotoTools } from '@/components/feed/edit/FeedPersonPhotoTools';
import { FeedPhotoIssue } from '@/components/feed/edit/FeedPhotoIssue';
import { FeedPhotoRemove } from '@/components/feed/edit/FeedPhotoRemove';
import { FeedPhotoSlotProgress } from '@/components/feed/edit/FeedPhotoSlotProgress';
import { SpacerTools } from '@/components/saveMyDate/editor/handles/SpacerTools';
import { GalleryEmptyTool } from '@/components/saveMyDate/editor/photos/gallery/GalleryEmptyTool';
import { PhotoSlotTool } from '@/components/saveMyDate/editor/photos/PhotoSlotTool';
import { ContactLinkTool } from '@/components/saveMyDate/editor/popup/ContactLinkTool';
import { LinkButtonTool } from '@/components/saveMyDate/editor/popup/LinkButtonTool';
import { LinkElementTool } from '@/components/saveMyDate/editor/popup/LinkElementTool';
import type { CanvasTools } from '@/lib/invitation/canvasTools';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';
import type { EventFieldLinks } from '@/lib/invitation/eventData';
import type { PhotoFieldSlot } from '@/lib/invitation/photoSlots';

type FeedCanvasToolOptions = {
    edit: InvitationEditorState['edit'];
    // An added photo's ✕.
    onRemoveElement: (elementId: string) => void;
    onRemovePhoto: (slot: PhotoFieldSlot) => void;
    // The event's pages, for a place the event fills.
    fieldLinks: EventFieldLinks;
};

// Feed edit mode's tools inside a Save my date block: a photo the host added gets a ✕ (Open question 7), a spacer its
// height bar and ✕, a link button its text, address and ✕ (KAN-336, KAN-337), a person's
// photo can be added, moved, zoomed, changed and deleted, an empty gallery takes its first photos, and the theme's frame takes
// one to move and zoom. The renderer leaves these places, so guests get none of it.
export function feedCanvasTools({ edit, onRemoveElement, onRemovePhoto, fieldLinks }: FeedCanvasToolOptions): CanvasTools {
    return {
        element: (element) => {
            if (element.kind === 'image') return <FeedPhotoRemove elementId={element.id} onRemove={onRemoveElement} />;
            return element.kind === 'spacer' ? <SpacerTools element={element} edit={edit} /> : null;
        },
        photo: (slot, hasPhoto) => {
            if (slot.kind === 'frame') return <FeedFrameCamera slot={slot} hasPhoto={hasPhoto} />;
            return hasPhoto && slot.kind === 'field' ? <FeedPhotoSlotProgress slot={slot} /> : <PhotoSlotTool slot={slot} hasPhoto={hasPhoto} />;
        },
        framePhoto: (element) => <FeedFramePhotoTools element={element} edit={edit} />,
        // The photo band changes its photo in its settings; a person's has its buttons on it.
        fieldPhoto: (photo) => <FeedFieldPhotoTools photo={photo} edit={edit} hasCamera={photo.slot.path !== 'photo'} />,
        personPhoto: (slot, hasPhoto, photo) => (
            <FeedPersonPhotoTools slot={slot} hasPhoto={hasPhoto} onRemove={onRemovePhoto}>
                {photo}
            </FeedPersonPhotoTools>
        ),
        contactLink: (target, icon) => (
            <ContactLinkTool target={target} edit={edit}>
                {icon}
            </ContactLinkTool>
        ),
        linkButton: (target, className) => <LinkButtonTool target={target} edit={edit} className={className} fieldLinks={fieldLinks} />,
        linkElement: (element) => <LinkElementTool element={element} edit={edit} />,
        gallery: (sectionId, images) => (
            <>
                <GalleryEmptyTool sectionId={sectionId} images={images} edit={edit} />
                <FeedPhotoIssue sectionId={sectionId} />
            </>
        ),
    };
}
