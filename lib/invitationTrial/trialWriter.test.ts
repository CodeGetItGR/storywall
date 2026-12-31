import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/client';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { invitationTrials } from '@/lib/invitationTrial/api';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { standInEvent, standInSessions } from '@/lib/invitationTrial/standInEvent';
import { trialWriter } from '@/lib/invitationTrial/trialWriter';
import { createTrialCopy } from '@/lib/invitationTrial/workingCopy';

vi.mock('@/lib/invitationTrial/api', () => ({ invitationTrials: { save: vi.fn(), load: vi.fn(), uploadImage: vi.fn() } }));
// jsdom has no canvas.
vi.mock('browser-image-compression', () => ({ default: async (file: File) => file }));

const api = vi.mocked(invitationTrials);
const document = defaultFeedLayout();
const refused = (status: number, errorCode?: number) => new ApiError(status, { status, errorCode });

function setup(wait: boolean, details = EMPTY_TRIAL_DETAILS) {
    const copy = createTrialCopy({
        id: 't-1',
        owned: false,
        uploadsAccepted: true,
        revision: 1,
        content: { themeSlug: 'olive', document, details },
        imageUrls: {},
    });
    copy.start();
    const read = () => copy.store.getState().content.details;
    const writer = trialWriter(copy, {
        wait,
        event: () =>
            standInEvent({
                eventType: 'WEDDING',
                details: read(),
                coverUrl: copy.store.getState().imageUrls[read().coverImageId ?? ''] ?? null,
                modules: [],
                createdAt: '2026-12-31T10:00:00Z',
            }),
        sessions: () => standInSessions('WEDDING', read(), 'Ceremony'),
        upload: copy.upload,
    });
    return { copy, writer, read };
}

beforeEach(() => {
    vi.clearAllMocks();
    api.save.mockImplementation(async (_, { revision }) => ({ revision: revision + 1, expiresAt: '2099-01-01T00:00:00Z' }));
});

describe("the setup guide's writer", () => {
    it('answers once the change is stored', async () => {
        const { writer } = setup(true);
        const event = await writer.saveEvent({ title: 'Anna & Nikos' });
        expect(event.title).toBe('Anna & Nikos');
        expect(api.save).toHaveBeenCalledWith('t-1', expect.objectContaining({ details: expect.objectContaining({ title: 'Anna & Nikos' }) }));
    });

    it('takes a refused change back and says why, so the corrected one goes through', async () => {
        api.save.mockRejectedValueOnce(refused(400));
        const { writer, read } = setup(true);
        await expect(writer.saveGiftAccount({ iban: 'bad', accountHolder: 'A', bankName: 'B' })).rejects.toMatchObject({ status: 400 });
        expect(read().giftAccount).toBeNull();
        await expect(writer.saveGiftAccount({ iban: 'GR1', accountHolder: 'A', bankName: 'B' })).resolves.toMatchObject({ iban: 'GR1', note: null });
    });

    it('fails, but not as stale, on newer changes from another tab', async () => {
        api.save.mockRejectedValueOnce(refused(409, 5208));
        api.load.mockRejectedValueOnce(new Error('offline'));
        const { writer } = setup(true);
        const failure = await writer
            .saveLayout({ revision: 0, themeSlug: null, document: { ...document, sections: [] } })
            .catch((error: unknown) => error);
        expect(failure).toBeInstanceOf(Error);
        expect(failure).not.toBeInstanceOf(ApiError);
    });
});

describe("the editor's writer", () => {
    it('answers at once and leaves the saving to the copy', async () => {
        const { writer, copy } = setup(false);
        await writer.saveEvent({ title: 'A' });
        expect(api.save).not.toHaveBeenCalled();
        expect(copy.store.getState().status).toBe('unsaved');
    });

    it('keeps the design when the layout names none', async () => {
        const { writer, copy } = setup(false);
        await writer.saveLayout({ revision: 0, themeSlug: null, document });
        expect(copy.store.getState().content.themeSlug).toBe('olive');
        await writer.saveLayout({ revision: 0, themeSlug: 'sea', document });
        expect(copy.store.getState().content.themeSlug).toBe('sea');
    });

    it('makes, changes and takes away the reception, and the main session is the event itself', async () => {
        const { writer, read } = setup(false);
        const made = await writer.createSession({ eventId: 'x', title: 'Party', locationName: 'Hall' } as Parameters<typeof writer.createSession>[0]);
        expect(made).toMatchObject({ title: 'Party', locationName: 'Hall', isSecondary: true });
        expect(await writer.updateSession(made.id, { locationName: 'Garden' })).toMatchObject({ title: 'Party', locationName: 'Garden' });
        const [main] = standInSessions('WEDDING', read());
        expect(await writer.updateSession(main.id, { locationName: 'Church' })).toMatchObject({ locationName: 'Church', isMain: true });
        expect(read().locationName).toBe('Church');
        await writer.deleteSession(made.id);
        expect(read().reception).toBeNull();
    });

    it('uploads a cover as a cover, and the event shows it once picked', async () => {
        api.uploadImage.mockResolvedValue({ mediaId: 'c-1', url: '/c-1.jpg', width: null, height: null });
        const { writer } = setup(false);
        const media = await writer.uploadCover(new File(['x'], 'c.jpg', { type: 'image/jpeg' }));
        expect(media).toMatchObject({ id: 'c-1', mediaUrl: '/c-1.jpg' });
        expect(api.uploadImage).toHaveBeenCalledWith('t-1', expect.objectContaining({ purpose: 'COVER' }));
        expect((await writer.saveEvent({ coverMediaId: 'c-1' })).coverMedia?.mediaUrl).toBe('/c-1.jpg');
    });
});
