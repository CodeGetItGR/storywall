import type { TypedGiftAccount } from '@/hooks/useInvitationGift';
import type { StoredPhoto } from '@/hooks/usePhotoSlotUploads';
import type { PricedExtrasSource } from '@/hooks/usePricedExtras';
import type { FeedLayoutSaveRequestDto } from '@/lib/api/types';
import type { EventWriter } from '@/lib/eventWriter';
import type { FeedLayoutView } from '@/lib/feedLayout';
import type { SaveStatus } from '@/lib/invitation/draftAutosave';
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
    // Where the event's own fields go when there is no event yet.
    event?: EventWriter;
    // The gift account the invitation shows, when there is no event to read it from.
    giftAccount?: TypedGiftAccount | null;
    // It saves by itself: save is then called with every change, without waiting for its answer, and status says how it
    // went. Edit mode has no Save and no Cancel.
    autosave?: { status: SaveStatus; retry: () => void };
    // Opens the setup guide on the date and the places, for the reception's; absent: there is no guide.
    openPlaces?: () => void;
    // The extras with a price it offers in the Add section sheet, while there is no event to buy them for.
    priced?: PricedExtrasSource;
    // Follows a photo from the pick to its place on the page, so leaving can wait for it.
    track?: <T>(upload: Promise<T>) => Promise<T>;
};
