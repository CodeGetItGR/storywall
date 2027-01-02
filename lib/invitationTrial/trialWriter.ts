import type { StoredPhoto } from '@/hooks/usePhotoSlotUploads';
import type { EventDetailResponseDto, EventGiftAccountResponseDto, EventSessionResponseDto } from '@/lib/api/types';
import type { EventWriter } from '@/lib/eventWriter';
import { isTransientSaveError } from '@/lib/invitation/drafts';
import { compressPhoto } from '@/lib/invitation/photoUpload';
import type { TrialImageDto, TrialImageUpload } from '@/lib/invitationTrial/api';
import { applyEventPatch, applyReception } from '@/lib/invitationTrial/details';
import { standInCover } from '@/lib/invitationTrial/standInEvent';
import { TRIAL_EVENT_ID } from '@/lib/invitationTrial/trialEvent';
import type { TrialDetails } from '@/lib/invitationTrial/types';
import type { TrialCopy, TrialWork } from '@/lib/invitationTrial/workingCopy';

export type TrialPhotoUploader = (image: Pick<TrialImageUpload, 'file' | 'purpose'>) => Promise<TrialImageDto>;

type TrialWriterInput = {
    // The setup guide goes to its next step only once a step is stored. The editor doesn't wait: its row says how saving goes.
    wait: boolean;
    // The stand-in as the copy is now.
    event: () => EventDetailResponseDto;
    sessions: () => EventSessionResponseDto[];
    upload: TrialPhotoUploader;
};

export function trialGiftAccount({ giftAccount }: TrialDetails): EventGiftAccountResponseDto | null {
    if (!giftAccount) return null;
    return { id: TRIAL_EVENT_ID, eventId: TRIAL_EVENT_ID, updatedAt: '', ...giftAccount, note: giftAccount.note ?? null };
}

export function storedTrialPhoto({ mediaId, url, width, height }: TrialImageDto): StoredPhoto {
    return { mediaId, url, width: width ?? 0, height: height ?? 0 };
}

// The event's own patch empties a field with ''.
const emptied = (value: string | null | undefined) => (value === null ? '' : value);

// Where the editor and the setup guide save while there is no event: the visitor's one copy.
export function trialWriter(copy: TrialCopy, { wait, event, sessions, upload }: TrialWriterInput): EventWriter {
    const content = () => copy.store.getState().content;

    const save = async (next: Partial<TrialWork>) => {
        const before = content();
        copy.change(next);
        if (!wait) return;
        const changed = content();
        if (await copy.flush()) return;
        const { error, status } = copy.store.getState();
        // Its own dialog says there is a newer copy. Never the server's refusal: the guide would answer that one by itself.
        if (status === 'conflict' || !error) throw new Error('The invitation was not saved');
        // Refused for what it says: the guide keeps what was typed, and nothing else has to wait for it to be corrected.
        if (!isTransientSaveError(error) && content() === changed) copy.change(before);
        throw error;
    };
    const saveDetails = (change: (details: TrialDetails) => TrialDetails) => save({ details: change(content().details) });

    return {
        saveEvent: async (patch) => {
            await saveDetails((details) => applyEventPatch(details, patch));
            return event();
        },
        createSession: async (input) => {
            await saveDetails((details) => applyReception(details, input));
            return sessions()[1];
        },
        updateSession: async (id, patch) => {
            const isMain = sessions()[0].id === id;
            const { startAt, endAt, locationName, locationAddress, mapsUrl } = patch;
            await saveDetails((details) =>
                isMain
                    ? applyEventPatch(details, {
                          startAt: emptied(startAt),
                          endAt: emptied(endAt),
                          locationName,
                          locationAddress,
                          mapsUrl: emptied(mapsUrl),
                      })
                    : applyReception(details, patch),
            );
            return sessions()[isMain ? 0 : 1];
        },
        deleteSession: () => saveDetails((details) => applyReception(details, null)),
        uploadCover: (file) =>
            copy.track(
                (async () => {
                    const { mediaId, url } = await upload({ file: await compressPhoto(file), purpose: 'COVER' });
                    return standInCover(mediaId, url, event().createdAt)!;
                })(),
            ),
        saveGiftAccount: async (giftAccount) => {
            await saveDetails((details) => ({ ...details, giftAccount }));
            return trialGiftAccount(content().details)!;
        },
        saveLayout: async ({ themeSlug, document }) => {
            await save({ document: document as TrialWork['document'], themeSlug: themeSlug || content().themeSlug });
            // The copy keeps the real one.
            return { revision: 0 };
        },
        latestLayout: async () => ({ ...(await copy.load()), updatedAt: event().updatedAt }),
        sendPhoto: async (body) => storedTrialPhoto(await upload({ file: body.get('file') as Blob, purpose: 'PHOTO' })),
        mark: copy.mark,
    };
}
