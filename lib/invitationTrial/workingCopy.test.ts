import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/client';
import { ERROR_CODES } from '@/lib/api/errors';
import { clearSession, setSession } from '@/lib/auth/tokenStore';
import { defaultFeedLayout } from '@/lib/feedLayout';
import type { InvitationDocument } from '@/lib/invitation/document';
import { AUTOSAVE_DEBOUNCE_MS } from '@/lib/invitation/draftAutosave';
import { invitationTrials } from '@/lib/invitationTrial/api';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { forgetTrialKey, saveTrialKey, trialForTheme, trialKey } from '@/lib/invitationTrial/keys';
import type { InvitationTrialDto, InvitationTrialSummaryDto } from '@/lib/invitationTrial/types';
import { createTrialCopy, type TrialCopyStart } from '@/lib/invitationTrial/workingCopy';

vi.mock('@/lib/invitationTrial/api', () => ({
    invitationTrials: { list: vi.fn(), create: vi.fn(), load: vi.fn(), save: vi.fn(), claim: vi.fn(), uploadImage: vi.fn() },
}));

const api = vi.mocked(invitationTrials);
const EXPIRES = '2099-01-01T00:00:00Z';
const document = defaultFeedLayout();
const NEW: TrialCopyStart = {
    id: null,
    owned: false,
    uploadsAccepted: false,
    revision: 0,
    content: { themeSlug: 'olive', document, details: EMPTY_TRIAL_DETAILS },
    imageUrls: {},
};
const STORED: TrialCopyStart = { ...NEW, id: 't-1', revision: 4 };

const answer = (overrides: Partial<InvitationTrialDto> = {}) =>
    ({
        id: 't-1',
        token: 'key',
        eventId: null,
        eventType: 'WEDDING',
        revision: 1,
        expiresAt: EXPIRES,
        owned: false,
        uploadsAccepted: false,
        themeSlug: 'olive',
        document,
        details: EMPTY_TRIAL_DETAILS,
        imageUrls: {},
        coverUrl: null,
        ...overrides,
    }) as InvitationTrialDto;
const titled = (title: string) => ({ details: { ...EMPTY_TRIAL_DETAILS, title } });
const refused = (status: number, errorCode?: number) => new ApiError(status, { status, errorCode } as ConstructorParameters<typeof ApiError>[1]);
const photo = { file: new Blob(['x']), purpose: 'PHOTO' as const };

function open(start: TrialCopyStart) {
    const copy = createTrialCopy(start);
    return { copy, stop: copy.start(), state: () => copy.store.getState() };
}

beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    forgetTrialKey('t-1');
    api.create.mockResolvedValue(answer());
    api.save.mockImplementation(async (_, { revision }) => ({ revision: revision + 1, expiresAt: EXPIRES }));
    api.uploadImage.mockResolvedValue({ mediaId: 'm-1', url: '/m-1.jpg', width: 10, height: 20 });
});
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.clearAllMocks();
});

describe('a visitor invitation that is not stored yet', () => {
    it('creates nothing on opening or closing', async () => {
        const { stop } = open(NEW);
        await vi.advanceTimersByTimeAsync(20_000);
        stop();
        expect(api.create).not.toHaveBeenCalled();
    });

    it('is created once with three quick saves and a photo', async () => {
        let created!: (dto: InvitationTrialDto) => void;
        api.create.mockReturnValue(new Promise((resolve) => (created = resolve)));
        const { copy, state } = open(NEW);

        copy.change(titled('A'));
        const saves = [copy.flush()];
        copy.change(titled('B'));
        saves.push(copy.flush());
        const upload = copy.upload(photo);
        copy.change(titled('C'));
        saves.push(copy.flush());
        await vi.advanceTimersByTimeAsync(0);
        expect(api.save).not.toHaveBeenCalled();
        expect(api.uploadImage).not.toHaveBeenCalled();

        created(answer());
        expect(await Promise.all(saves)).toEqual([true, true, true]);
        await upload;
        expect(api.create).toHaveBeenCalledOnce();
        expect(api.save).toHaveBeenLastCalledWith('t-1', expect.objectContaining({ revision: 1, details: expect.objectContaining({ title: 'C' }) }));
        expect(api.uploadImage).toHaveBeenCalledWith('t-1', photo);
        expect(state()).toMatchObject({ id: 't-1', status: 'saved', remembered: true, uploadsAccepted: true, imageUrls: { 'm-1': '/m-1.jpg' } });
        expect(trialForTheme('olive')).toBe('t-1');
    });

    it('says so when the browser cannot remember it, and still saves', async () => {
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        const { copy, state } = open(NEW);
        copy.change(titled('A'));
        expect(await copy.flush()).toBe(true);
        expect(state().remembered).toBe(false);
        copy.change(titled('B'));
        expect(await copy.flush()).toBe(true);
    });

    it('needs no key on an account', async () => {
        api.create.mockResolvedValue(answer({ token: null, owned: true }));
        const { copy, state } = open(NEW);
        copy.change(titled('A'));
        await copy.flush();
        expect(state()).toMatchObject({ owned: true, remembered: true });
        expect(trialKey('t-1')).toBeNull();
    });

    it('tries again after a refused start, and keeps why', async () => {
        api.create.mockRejectedValueOnce(refused(409, 5240));
        const { copy, state } = open(NEW);
        copy.change(titled('A'));
        expect(await copy.flush()).toBe(false);
        expect(state()).toMatchObject({ status: 'error', id: null });
        expect(state().error).toMatchObject({ status: 409 });
        expect(await copy.flush()).toBe(true);
        expect(state()).toMatchObject({ status: 'saved', id: 't-1', error: null });
    });

    describe('when the answer to the first save was lost', () => {
        const signIn = () => setSession({ accessToken: 'token', userId: 'u-1' } as Parameters<typeof setSession>[0]);
        const listed = (id: string, themeSlug = 'olive') => ({ id, themeSlug }) as InvitationTrialSummaryDto;
        afterEach(() => clearSession());

        it("goes on with the account's one that has what was sent, and saves what changed since", async () => {
            signIn();
            api.create.mockRejectedValueOnce(new TypeError('Failed to fetch'));
            api.list.mockResolvedValue([listed('t-other'), listed('t-sea', 'sea'), listed('t-1')]);
            api.load.mockImplementation(async (id) =>
                answer({ id, owned: true, token: null, revision: 3, ...titled(id === 't-1' ? 'A' : 'Another') }),
            );
            const { copy, state } = open(NEW);
            copy.change(titled('A'));
            const saved = copy.flush();
            await vi.advanceTimersByTimeAsync(0);
            copy.change(titled('B'));
            await vi.advanceTimersByTimeAsync(5000);
            expect(await saved).toBe(true);
            expect(api.create).toHaveBeenCalledOnce();
            expect(state()).toMatchObject({ id: 't-1', owned: true, status: 'saved' });
            expect(api.save).toHaveBeenLastCalledWith('t-1', expect.objectContaining({ revision: 3, ...titled('B') }));
        });

        it('starts it when the account has none with what was sent', async () => {
            signIn();
            api.create.mockRejectedValueOnce(refused(503));
            api.list.mockResolvedValue([listed('t-other')]);
            api.load.mockResolvedValue(answer({ id: 't-other', ...titled('Another') }));
            const { copy, state } = open(NEW);
            copy.change(titled('A'));
            const saved = copy.flush();
            await vi.advanceTimersByTimeAsync(5000);
            expect(await saved).toBe(true);
            expect(api.list).toHaveBeenCalledOnce();
            expect(api.create).toHaveBeenCalledTimes(2);
            expect(state().id).toBe('t-1');
        });

        it('asks for no list without an account', async () => {
            api.create.mockRejectedValueOnce(refused(503));
            const { copy } = open(NEW);
            copy.change(titled('A'));
            const saved = copy.flush();
            await vi.advanceTimersByTimeAsync(5000);
            expect(await saved).toBe(true);
            expect(api.list).not.toHaveBeenCalled();
        });
    });

    it('keeps the closed guide without creating anything, and sends it with the next change', async () => {
        const { copy, stop } = open(NEW);
        copy.mark('closed');
        await vi.advanceTimersByTimeAsync(20_000);
        stop();
        expect(api.create).not.toHaveBeenCalled();
        const again = copy.start();
        copy.change({ themeSlug: 'sea' });
        await copy.flush();
        again();
        expect(api.create).toHaveBeenCalledWith(
            expect.objectContaining({ themeSlug: 'sea', details: expect.objectContaining({ setupMark: 'closed' }) }),
        );
    });

    it('says it is saved once publish goes through after a refusal', async () => {
        api.create.mockRejectedValueOnce(refused(503));
        const { copy, state } = open(NEW);
        expect(await copy.settle()).toBe(false);
        expect(state().status).toBe('error');
        expect(await copy.settle()).toBe(true);
        expect(state()).toMatchObject({ status: 'saved', error: null });
    });

    it('keeps why no photo is taken for now, until one is', async () => {
        const paused = refused(503, ERROR_CODES.INVITATION_TRIAL_UPLOADS_PAUSED);
        api.uploadImage.mockRejectedValueOnce(paused);
        const { copy, state } = open(STORED);
        await expect(copy.upload(photo)).rejects.toBe(paused);
        expect(state().error).toBe(paused);
        await copy.upload(photo);
        expect(state().error).toBeNull();
    });

    it('is stored by publish even with nothing changed', async () => {
        const { copy, state } = open(NEW);
        expect(await copy.settle()).toBe(true);
        expect(state().id).toBe('t-1');
        expect(api.save).not.toHaveBeenCalled();
    });
});

describe('a stored visitor invitation', () => {
    it('saves by itself and moves the end of its key', async () => {
        saveTrialKey('t-1', { token: 'key', themeSlug: 'olive', expiresAt: '2098-01-01T00:00:00Z' });
        const { copy, state } = open(STORED);
        copy.change(titled('A'));
        await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS);
        expect(api.save).toHaveBeenCalledWith('t-1', expect.objectContaining({ revision: 4 }));
        expect(state().status).toBe('saved');
        expect(trialKey('t-1')?.expiresAt).toBe(EXPIRES);
    });

    it('sends what undo brings back after an autosave', async () => {
        const { copy } = open(STORED);
        copy.change(titled('A'));
        await copy.flush();
        copy.change({ details: EMPTY_TRIAL_DETAILS });
        await copy.flush();
        expect(api.save).toHaveBeenLastCalledWith('t-1', expect.objectContaining({ revision: 5, details: EMPTY_TRIAL_DETAILS }));
    });

    it('sends what is left when the page closes', async () => {
        const { copy, stop } = open(STORED);
        copy.change(titled('A'));
        stop();
        await vi.advanceTimersByTimeAsync(0);
        expect(api.save).toHaveBeenCalledOnce();
    });

    it("goes on after its own save's answer was lost, however the server writes the moments", async () => {
        const details = { ...EMPTY_TRIAL_DETAILS, startAt: '2099-07-04T15:00:00.000Z' };
        api.save.mockRejectedValueOnce(refused(409, 5208));
        api.load.mockResolvedValue(answer({ revision: 5, details: { ...details, startAt: '2099-07-04T15:00:00Z' } }));
        const { copy, state } = open(STORED);
        copy.change({ details });
        expect(await copy.flush()).toBe(true);
        copy.change({ themeSlug: 'sea' });
        await copy.flush();
        expect(api.save).toHaveBeenLastCalledWith('t-1', expect.objectContaining({ revision: 5 }));
        expect(state().status).toBe('saved');
    });

    it('stops on newer changes from another tab', async () => {
        api.save.mockRejectedValueOnce(refused(409, 5208));
        api.load.mockResolvedValue(answer({ revision: 9, details: { ...EMPTY_TRIAL_DETAILS, title: 'Theirs' } }));
        const { copy, state } = open(STORED);
        copy.change(titled('Mine'));
        expect(await copy.flush()).toBe(false);
        expect(state()).toMatchObject({ status: 'conflict', lost: null });
    });

    it('is gone when the server no longer opens it', async () => {
        api.save.mockRejectedValue(refused(404));
        const { copy, state } = open(STORED);
        copy.change(titled('A'));
        expect(await copy.flush()).toBe(false);
        expect(state().lost).toBe('gone');
        await vi.advanceTimersByTimeAsync(20_000);
        expect(api.save).toHaveBeenCalledOnce();
    });

    it('names the event it became', async () => {
        api.save.mockRejectedValue(refused(409, 5239));
        api.load.mockResolvedValue({ id: 't-1', eventId: 'e-1' } as InvitationTrialDto);
        const { copy, state } = open(STORED);
        copy.change(titled('A'));
        await copy.flush();
        expect(state().lost).toEqual({ eventId: 'e-1' });
    });

    it("leaves out the framing of a cover photo that isn't the cover any more", async () => {
        const [cover, ...rest] = document.sections;
        const framed = { ...cover, data: { ...cover.data, framePhoto: { coverMediaId: 'c-1' } } };
        const { copy } = open(STORED);
        copy.change({
            document: { ...document, sections: [framed, ...rest] } as InvitationDocument,
            details: { ...EMPTY_TRIAL_DETAILS, coverImageId: 'c-2' },
        });
        await copy.flush();
        const sent = api.save.mock.lastCall?.[1].document as InvitationDocument;
        expect(sent.sections[0].data).not.toHaveProperty('framePhoto');
    });

    it('waits for photos and what they change before publish', async () => {
        const { copy } = open(STORED);
        let done!: () => void;
        void copy.track(new Promise<void>((resolve) => (done = resolve)).then(() => copy.change(titled('With photo'))));
        const settled = vi.fn();
        void copy.settle().then(settled);
        await vi.advanceTimersByTimeAsync(5000);
        expect(settled).not.toHaveBeenCalled();
        done();
        await vi.advanceTimersByTimeAsync(10);
        expect(settled).toHaveBeenCalledWith(true);
        expect(api.save).toHaveBeenLastCalledWith('t-1', expect.objectContaining(titled('With photo')));
    });
});

describe('moving it to an account', () => {
    beforeEach(() => void saveTrialKey('t-1', { token: 'key', themeSlug: 'olive', expiresAt: EXPIRES }));

    it('waits for the save on its way, and the next save waits for it', async () => {
        const order: string[] = [];
        let saved!: () => void;
        api.save.mockImplementation(async (_, { revision }) => {
            order.push('save');
            if (order.length === 1) await new Promise<void>((resolve) => (saved = resolve));
            return { revision: revision + 1, expiresAt: EXPIRES };
        });
        api.claim.mockImplementation(async () => {
            order.push('claim');
            return answer({ owned: true, token: null });
        });
        const { copy, state } = open(STORED);
        copy.change(titled('A'));
        const first = copy.flush();
        await vi.advanceTimersByTimeAsync(0);
        const claimed = copy.claim();
        copy.change(titled('B'));
        const second = copy.flush();
        saved();
        expect(await claimed).toBe(true);
        await Promise.all([first, second]);
        expect(order[0]).toBe('save');
        expect(order).toContain('claim');
        expect(state()).toMatchObject({ owned: true, id: 't-1' });
        expect(trialKey('t-1')).toBeNull();
    });

    it('happens once for two asks, and not at all for one already on an account', async () => {
        api.claim.mockResolvedValue(answer({ owned: true, token: null }));
        const { copy } = open(STORED);
        expect(await Promise.all([copy.claim(), copy.claim()])).toEqual([true, true]);
        expect(await copy.claim()).toBe(true);
        expect(api.claim).toHaveBeenCalledOnce();
    });

    it('keeps the key when the server is busy', async () => {
        api.claim.mockRejectedValue(refused(503));
        const { copy, state } = open(STORED);
        expect(await copy.claim()).toBe(false);
        expect(trialKey('t-1')).not.toBeNull();
        expect(state().lost).toBeNull();
    });

    it('is gone when another account has it', async () => {
        api.claim.mockRejectedValue(refused(404));
        const { copy, state } = open(STORED);
        expect(await copy.claim()).toBe(false);
        expect(trialKey('t-1')).toBeNull();
        expect(state().lost).toBe('gone');
    });

    // Another tab moved it, and took the key both tabs shared.
    it('asks the server when this browser has no key any more', async () => {
        forgetTrialKey('t-1');
        api.claim.mockResolvedValue(answer({ owned: true, token: null }));
        const { copy, state } = open(STORED);
        expect(await copy.claim()).toBe(true);
        expect(api.claim).toHaveBeenCalledWith('t-1');
        expect(state().owned).toBe(true);
    });

    it("is gone when there is no key and it is not the account's", async () => {
        forgetTrialKey('t-1');
        api.claim.mockRejectedValue(refused(404));
        const { copy, state } = open(STORED);
        expect(await copy.claim()).toBe(false);
        expect(state().lost).toBe('gone');
    });

    it('takes the one being created with it', async () => {
        forgetTrialKey('t-1');
        let created!: (dto: InvitationTrialDto) => void;
        api.create.mockReturnValue(new Promise((resolve) => (created = resolve)));
        api.claim.mockResolvedValue(answer({ owned: true, token: null }));
        const { copy, state } = open(NEW);
        copy.change(titled('A'));
        const saved = copy.flush();
        await vi.advanceTimersByTimeAsync(0);
        const claimed = copy.claim();
        created(answer());
        expect(await claimed).toBe(true);
        expect(await saved).toBe(true);
        expect(api.claim).toHaveBeenCalledWith('t-1');
        expect(state().owned).toBe(true);
    });

    it('has nothing to move before it is stored', async () => {
        const { copy } = open(NEW);
        expect(await copy.claim()).toBe(true);
        expect(api.claim).not.toHaveBeenCalled();
    });
});
