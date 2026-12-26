import type { StoredPhoto } from '@/hooks/usePhotoSlotUploads';
import type { FeedLayoutSaveRequestDto } from '@/lib/api/types';
import type { FeedLayoutView } from '@/lib/feedLayout';
import type { ImageUploader } from '@/lib/invitation/editorUploads';
import type { ThemeEdits } from '@/lib/themeEditorSave';

// Where feed edit mode reads and writes when it isn't editing an event's own feed: a Save my date theme's feed version,
// which the admin edits with the hosts' tools (KAN-280). Without one, edit mode works on the event's feed layout.
export type FeedEditSource = {
    // What edit mode opens on.
    layout: FeedLayoutView;
    // The theme's design, share image and card, edited beside the layout in one history; absent: only the layout is.
    content?: ThemeEdits;
    // Stores the layout, and the content when there is one; answers with the revision the next save names.
    save: (request: FeedLayoutSaveRequestDto, content?: ThemeEdits) => Promise<{ revision: number }>;
    // Whether save failed on a stale revision: someone saved since this copy was loaded.
    isStale: (error: unknown) => boolean;
    saving: boolean;
    // After a conflict: brings in the stored copy. Edit mode stays open on it.
    reload: () => Promise<void>;
    // The block sheet's and the block tools' photos.
    uploadImage: ImageUploader;
    // The people's and the galleries' photo slots.
    sendPhoto: (body: FormData) => Promise<StoredPhoto>;
};
