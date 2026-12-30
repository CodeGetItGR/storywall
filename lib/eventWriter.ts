import type { StoredPhoto } from '@/hooks/usePhotoSlotUploads';
import type {
    EventDetailResponseDto,
    EventGiftAccountRequestDto,
    EventGiftAccountResponseDto,
    EventPatchDto,
    EventSessionPatchDto,
    EventSessionRequestDto,
    EventSessionResponseDto,
    FeedLayoutDto,
    FeedLayoutSaveRequestDto,
    MediaResponseDto,
} from '@/lib/api/types';
import type { SetupMarker } from '@/lib/invitationSetup/opening';

// Where the editor and the setup guide save an event's own fields when it isn't an event yet: a design someone tries
// before there is an account. Without one, they save to the event.
export type EventWriter = {
    // The event the screens are given has the change by the time this answers.
    saveEvent: (patch: EventPatchDto) => Promise<EventDetailResponseDto>;
    createSession: (input: EventSessionRequestDto) => Promise<EventSessionResponseDto>;
    updateSession: (id: string, patch: EventSessionPatchDto) => Promise<EventSessionResponseDto>;
    deleteSession: (id: string) => Promise<void>;
    uploadCover: (file: File) => Promise<MediaResponseDto>;
    saveGiftAccount: (input: EventGiftAccountRequestDto) => Promise<EventGiftAccountResponseDto>;
    // Refuses a revision that isn't the stored one, like the event's feed layout.
    saveLayout: (request: FeedLayoutSaveRequestDto) => Promise<{ revision: number }>;
    // The stored invitation, read after such a refusal; null: nothing stored yet.
    latestLayout: () => Promise<FeedLayoutDto | null>;
    sendPhoto: (body: FormData) => Promise<StoredPhoto>;
    // The setup guide was closed or finished.
    mark: (marker: SetupMarker) => void;
};
