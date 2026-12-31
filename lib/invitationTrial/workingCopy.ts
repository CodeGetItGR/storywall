import { createStore, type StoreApi } from 'zustand/vanilla';

import { ERROR_CODES, getErrorCode } from '@/lib/api/errors';
import { getAccessToken } from '@/lib/auth/tokenStore';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createDraftAutosave, type DraftAutosave, type SaveStatus } from '@/lib/invitation/draftAutosave';
import { isLostDraftError, isStaleRevision, isTransientSaveError, sameDocument } from '@/lib/invitation/drafts';
import type { SetupMarker } from '@/lib/invitationSetup/opening';
import { invitationTrials, type TrialImageDto, type TrialImageUpload } from '@/lib/invitationTrial/api';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { forgetTrialKey, moveTrialExpiry, saveTrialKey } from '@/lib/invitationTrial/keys';
import { trialRefusal } from '@/lib/invitationTrial/refusals';
import type { InvitationTrialDto, TrialDetails } from '@/lib/invitationTrial/types';

// What a visitor designs: the one copy the setup guide, the settings and the editor all change and save through, so they
// never save over each other. It lives outside the query cache, which signing in empties.

export type TrialWork = { themeSlug: string; document: InvitationDocument; details: TrialDetails };

export type TrialCopyStart = {
    // null until the first save or photo creates it.
    id: string | null;
    owned: boolean;
    uploadsAccepted: boolean;
    revision: number;
    content: TrialWork;
    // Image id to address, the cover's too.
    imageUrls: Record<string, string>;
};

// Nothing more can be saved: it can't be opened any more, or it is an event now.
export type TrialLost = 'gone' | { eventId: string };

export type TrialCopyState = Omit<TrialCopyStart, 'revision'> & {
    // false: this browser can't keep the key, so closing the page loses it.
    remembered: boolean;
    status: SaveStatus;
    // Why the last save failed, or why no photo is taken; null once one goes through.
    error: unknown;
    lost: TrialLost | null;
};

export type TrialCopy = {
    store: StoreApi<TrialCopyState>;
    // Saves by itself until the answer is called, which sends what is left.
    start: () => () => void;
    change: (next: Partial<TrialWork>) => void;
    // The setup guide was closed or finished. Closing it alone creates nothing.
    mark: (marker: SetupMarker) => void;
    // Saves now and waits; false: not everything is saved.
    flush: () => Promise<boolean>;
    // Like flush, after the photos on their way, and what was never saved is created.
    settle: () => Promise<boolean>;
    // A photo that settle waits for: from the pick to its place on the page.
    track: <T>(upload: Promise<T>) => Promise<T>;
    upload: (image: TrialImageUpload) => Promise<TrialImageDto>;
    // Moves it to the signed-in account; true when it is the account's, or not stored yet.
    claim: () => Promise<boolean>;
    load: () => Promise<InvitationTrialDto>;
    // The one the server holds after the last save.
    revision: () => number;
};

export function trialWork(dto: InvitationTrialDto, document: InvitationDocument): TrialWork {
    return { themeSlug: dto.themeSlug, document, details: { ...EMPTY_TRIAL_DETAILS, ...dto.details } };
}

const MOMENTS = ['startAt', 'endAt', 'rsvpDeadline'] as const;
const moment = (value: string | null) => (value && !Number.isNaN(Date.parse(value)) ? new Date(value).toISOString() : value);

// The server may write the same moment another way.
function comparable({ themeSlug, document, details }: { themeSlug: string; document: unknown; details: TrialDetails }) {
    const moments = Object.fromEntries(MOMENTS.map((field) => [field, moment(details[field])]));
    const reception = details.reception && { ...details.reception, startAt: moment(details.reception.startAt) };
    return { themeSlug, document, details: { ...EMPTY_TRIAL_DETAILS, ...details, ...moments, reception } };
}

// Where the cover photo sits in the theme's frame is kept for one photo, and the server refuses it for another.
function withoutOldFraming(work: TrialWork): TrialWork {
    const cover = work.details.coverImageId;
    const isOld = ({ data }: InvitationDocument['sections'][number]) =>
        'framePhoto' in data && data.framePhoto !== undefined && data.framePhoto.coverMediaId !== cover;
    if (!work.document.sections.some(isOld)) return work;
    const sections = work.document.sections.map((section) => {
        if (!isOld(section)) return section;
        const data: Record<string, unknown> = { ...section.data };
        delete data.framePhoto;
        return { ...section, data } as typeof section;
    });
    return { ...work, document: { ...work.document, sections } };
}

const isPublished = (error: unknown) => getErrorCode(error) === ERROR_CODES.INVITATION_TRIAL_PUBLISHED;

// The account's trial that holds what one of these lost starts sent. The server can't tell a repeated start, and a second
// one would count as another unfinished invitation. Without an account there is no key to open it with: it expires.
async function findStarted(starts: readonly TrialWork[]): Promise<{ dto: InvitationTrialDto; content: TrialWork } | null> {
    if (!getAccessToken()) return null;
    for (const { id, themeSlug } of await invitationTrials.list()) {
        const candidates = starts.filter((start) => start.themeSlug === themeSlug);
        if (candidates.length === 0) continue;
        const dto = await invitationTrials.load(id);
        const content = candidates.find((start) => !dto.eventId && sameDocument(comparable(dto), comparable(start)));
        if (content) return { dto, content };
    }
    return null;
}
const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export function createTrialCopy({ revision: loadedRevision, ...loaded }: TrialCopyStart): TrialCopy {
    const store = createStore<TrialCopyState>(() => ({ ...loaded, remembered: true, status: 'saved', error: null, lost: null }));
    const { getState: now, setState: set } = store;
    let changeCount = 0;
    // What the server holds, and at which revision.
    let revision = loadedRevision;
    let stored = loaded.content;
    let lastSent: TrialWork | null = null;
    let autosave: DraftAutosave | null = null;
    let creating: Promise<void> | null = null;
    // Sent to be stored, and never answered.
    const lostStarts: TrialWork[] = [];
    let claiming: Promise<boolean> | null = null;
    const requests = new Set<Promise<unknown>>();
    const uploads = new Set<Promise<unknown>>();

    // The key opens it until it moves to the account, and the account from then on: no request crosses that moment.
    const send = async <T>(request: () => Promise<T>): Promise<T> => {
        while (claiming) await claiming;
        const sent = request();
        requests.add(sent);
        try {
            return await sent;
        } finally {
            requests.delete(sent);
        }
    };

    const load = async () => {
        const { id } = now();
        if (!id) throw new Error('Not stored yet');
        return send(() => invitationTrials.load(id));
    };

    const noteLost = async (error: unknown) => {
        if (isLostDraftError(error)) set({ lost: 'gone' });
        if (!isPublished(error)) return;
        try {
            const { eventId } = await load();
            if (eventId) set({ lost: { eventId } });
        } catch (cause) {
            if (isLostDraftError(cause)) set({ lost: 'gone' });
        }
    };

    // Every save and photo that comes before the first answer waits for that one.
    const ensureId = async (): Promise<string> => {
        if (!now().id) {
            // The new id is set before a claim that waited for this request goes on.
            creating ??= send(async () => {
                const found = lostStarts.length > 0 ? await findStarted(lostStarts) : null;
                if (found) {
                    revision = found.dto.revision;
                    stored = found.content;
                    set({ id: found.dto.id, owned: true, remembered: true });
                    return;
                }
                const content = withoutOldFraming(now().content);
                const dto = await invitationTrials.create(content).catch((error: unknown) => {
                    if (isTransientSaveError(error)) lostStarts.push(content);
                    throw error;
                });
                const remembered = !dto.token || saveTrialKey(dto.id, { token: dto.token, themeSlug: content.themeSlug, expiresAt: dto.expiresAt });
                revision = dto.revision;
                stored = content;
                set({ id: dto.id, owned: dto.owned, remembered });
            }).finally(() => (creating = null));
            await creating;
        }
        return now().id!;
    };

    const save = async (content: TrialWork) => {
        try {
            const id = await ensureId();
            if (!sameDocument(stored, content)) {
                const saved = await send(() => invitationTrials.save(id, { revision, ...content }));
                revision = saved.revision;
                stored = content;
                moveTrialExpiry(id, saved.expiresAt);
            }
            set({ error: null });
            return { revision };
        } catch (error) {
            if (!isStaleRevision(error)) {
                set({ error });
                await noteLost(error);
            }
            throw error;
        }
    };

    // Refused as stale: the engine compares this with what it sent.
    const loadLatest = async () => {
        const dto = await load();
        const sent = withoutOldFraming(now().content);
        for (const content of [lastSent, sent]) {
            if (!content || !sameDocument(comparable(dto), comparable(content))) continue;
            revision = dto.revision;
            stored = content;
            return { revision, document: content };
        }
        return { revision: dto.revision, document: null };
    };

    const start = () => {
        const read = () => ({ document: withoutOldFraming(now().content), changeCount });
        const isSaved = sameDocument(stored, read().document);
        const engine = createDraftAutosave<TrialWork>({
            revision,
            // -1: something was changed while nothing was saving.
            saved: { document: stored, changeCount: isSaved ? changeCount : -1 },
            read,
            save: (_, content) => {
                lastSent = content;
                return save(content);
            },
            loadLatest,
            onStatus: (status) => set({ status }),
            isLost: (error) => isLostDraftError(error) || isPublished(error),
        });
        autosave = engine;
        // Before it is stored the only such change is a closed guide, which waits for a real one.
        if (now().id && !isSaved) engine.changed();
        return () => {
            // A guide closed on an invitation nobody has changed isn't worth creating it.
            engine.dispose({ save: engine.status() !== 'saved' });
            if (autosave === engine) autosave = null;
        };
    };

    const put = (next: Partial<TrialWork>) => {
        changeCount += 1;
        set(({ content }) => ({ content: { ...content, ...next } }));
    };
    const change = (next: Partial<TrialWork>) => {
        put(next);
        autosave?.changed();
    };

    const flush = async () => (await autosave?.flush()) ?? false;

    const settle = async () => {
        while (uploads.size > 0) {
            await Promise.allSettled(uploads);
            // The page puts the photo in its place right after.
            await nextTask();
        }
        if (!(await flush())) return false;
        if (uploads.size > 0) return settle();
        if (now().id) return true;
        try {
            await save(withoutOldFraming(now().content));
            set({ status: 'saved' });
            return true;
        } catch {
            set({ status: 'error' });
            return false;
        }
    };

    const claim = (): Promise<boolean> => {
        claiming ??= (async () => {
            await Promise.allSettled(requests);
            const { id, owned } = now();
            if (!id || owned) return true;
            // Also without its key: another tab may have moved it to this account, and taken the key.
            try {
                const dto = await invitationTrials.claim(id);
                forgetTrialKey(id);
                if (dto.eventId) {
                    set({ owned: true, lost: { eventId: dto.eventId } });
                    return true;
                }
                set({ owned: true, remembered: true });
                return true;
            } catch (error) {
                // Expired, or another account's: the key opens nothing any more.
                if (isLostDraftError(error)) {
                    forgetTrialKey(id);
                    set({ lost: 'gone' });
                }
                return false;
            }
        })().finally(() => (claiming = null));
        return claiming;
    };

    const track = <T>(upload: Promise<T>): Promise<T> => {
        uploads.add(upload);
        const done = () => void uploads.delete(upload);
        upload.then(done, done);
        return upload;
    };

    const upload = async (image: TrialImageUpload) => {
        try {
            const id = await ensureId();
            const saved = await send(() => invitationTrials.uploadImage(id, image));
            set(({ imageUrls }) => ({ error: null, uploadsAccepted: true, imageUrls: { ...imageUrls, [saved.mediaId]: saved.url } }));
            return saved;
        } catch (error) {
            if (trialRefusal(error)) set({ error });
            await noteLost(error);
            throw error;
        }
    };

    return {
        store,
        start,
        change,
        mark: (marker) => {
            const details = { ...now().content.details, setupMark: marker };
            if (now().id || creating || autosave?.status() !== 'saved') change({ details });
            else put({ details });
        },
        flush,
        settle,
        track,
        upload: (image) => track(upload(image)),
        claim,
        load,
        revision: () => revision,
    };
}
