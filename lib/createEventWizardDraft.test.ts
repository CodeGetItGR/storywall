import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    clearAllCreateEventWizardDrafts,
    clearCreateEventWizardDraft,
    CREATE_WIZARD_DRAFT_KEY,
    CREATE_WIZARD_DRAFT_MAX_AGE_MS,
    type CreateEventWizardDraft,
    isCreateEventWizardDraftEmpty,
    readCreateEventWizardDraft,
    writeCreateEventWizardDraft,
} from '@/lib/createEventWizardDraft';

const DRAFT: CreateEventWizardDraft = {
    run: 'r1',
    step: 'details',
    eventType: 'BAPTISM',
    product: 'FEED',
    planCode: 'BASIC',
    durationPicks: { BASIC: 'opt-12' },
    title: 'Eleni',
    startAt: '2027-05-01T12:00',
    timezone: 'Europe/Athens',
    locationName: 'Agios Nikolaos',
    locationAddress: 'Athens',
    mapsUrl: '',
    themePresetId: null,
    saveMyDateThemeSlug: null,
    gift: { isGift: false, details: { recipientLabel: '', giverDisplayName: '', recipientEmail: '' } },
    checkoutCode: '',
    accountStepShown: false,
};

afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
    vi.useRealTimers();
});

describe('createEventWizardDraft', () => {
    it('keeps the Save my date theme pick', () => {
        writeCreateEventWizardDraft({ ...DRAFT, saveMyDateThemeSlug: 'gamos-002' });
        expect(readCreateEventWizardDraft()?.saveMyDateThemeSlug).toBe('gamos-002');
    });

    it('reads a draft saved before the field as no pick', () => {
        const { saveMyDateThemeSlug: _omitted, ...older } = DRAFT;
        window.localStorage.setItem(CREATE_WIZARD_DRAFT_KEY, JSON.stringify({ ...older, version: 1, savedAt: Date.now() }));
        expect(readCreateEventWizardDraft()?.saveMyDateThemeSlug).toBeNull();
    });

    it('reads a draft saved before products, or with an unknown one, as no product', () => {
        const { product: _omitted, ...older } = DRAFT;
        const stored = (value: object) =>
            window.localStorage.setItem(CREATE_WIZARD_DRAFT_KEY, JSON.stringify({ ...value, version: 1, savedAt: Date.now() }));
        stored(older);
        expect(readCreateEventWizardDraft()).toEqual({ ...DRAFT, product: null });
        stored({ ...older, product: 'CAKE' });
        expect(readCreateEventWizardDraft()?.product).toBeNull();
    });

    it('keeps whether the account step was shown', () => {
        writeCreateEventWizardDraft({ ...DRAFT, accountStepShown: true });
        expect(readCreateEventWizardDraft()?.accountStepShown).toBe(true);
        writeCreateEventWizardDraft({ ...DRAFT });
        expect(readCreateEventWizardDraft()?.accountStepShown).toBe(false);
    });

    it('reads back what it saved', () => {
        writeCreateEventWizardDraft(DRAFT);
        expect(readCreateEventWizardDraft()).toEqual(DRAFT);
    });

    it('forgets answers older than 7 days', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-11-01T10:00:00Z'));
        writeCreateEventWizardDraft(DRAFT);
        vi.setSystemTime(new Date(Date.parse('2026-11-01T10:00:00Z') + CREATE_WIZARD_DRAFT_MAX_AGE_MS + 1));
        expect(readCreateEventWizardDraft()).toBeNull();
    });

    it('ignores answers saved by another version', () => {
        window.localStorage.setItem(CREATE_WIZARD_DRAFT_KEY, JSON.stringify({ ...DRAFT, version: 999, savedAt: Date.now() }));
        expect(readCreateEventWizardDraft()).toBeNull();
    });

    it('ignores broken or tampered values', () => {
        window.localStorage.setItem(CREATE_WIZARD_DRAFT_KEY, '{not json');
        expect(readCreateEventWizardDraft()).toBeNull();
        window.localStorage.setItem(CREATE_WIZARD_DRAFT_KEY, JSON.stringify({ version: 1, savedAt: Date.now(), step: 'hack', title: 5 }));
        expect(readCreateEventWizardDraft()).toMatchObject({ step: 'type', title: '' });
    });

    it('works when storage is blocked', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        expect(() => writeCreateEventWizardDraft(DRAFT)).not.toThrow();
        expect(readCreateEventWizardDraft()).toBeNull();
        expect(() => clearCreateEventWizardDraft()).not.toThrow();
    });

    it('clears', () => {
        writeCreateEventWizardDraft(DRAFT);
        clearCreateEventWizardDraft();
        expect(readCreateEventWizardDraft()).toBeNull();
    });

    it('tells a draft with nothing typed from one with answers', () => {
        expect(isCreateEventWizardDraftEmpty({ ...DRAFT, title: '', startAt: '', locationName: '', locationAddress: '' })).toBe(true);
        expect(isCreateEventWizardDraftEmpty(DRAFT)).toBe(false);
    });

    it('keeps the answers of each invitation being published apart', () => {
        writeCreateEventWizardDraft(DRAFT);
        writeCreateEventWizardDraft({ ...DRAFT, title: 'Anna', receptionMove: { id: 's2', patch: { startAt: '2027-05-01T18:00:00.000Z' } } }, 't-1');
        expect(Object.keys(window.localStorage).sort()).toEqual(['storywall.createEventWizard', 'storywall.createEventWizard.t-1']);
        expect(readCreateEventWizardDraft()?.title).toBe('Eleni');
        expect(readCreateEventWizardDraft('t-1')).toMatchObject({ title: 'Anna', receptionMove: { id: 's2' } });
        expect(readCreateEventWizardDraft('t-2')).toBeNull();
        clearCreateEventWizardDraft('t-1');
        expect(readCreateEventWizardDraft('t-1')).toBeNull();
        expect(readCreateEventWizardDraft()).not.toBeNull();
    });

    it('keeps what the design had picked, which only a design has', () => {
        writeCreateEventWizardDraft({ ...DRAFT, designPicks: 'qr,wishbook' }, 't-1');
        expect(readCreateEventWizardDraft('t-1')?.designPicks).toBe('qr,wishbook');
        writeCreateEventWizardDraft({ ...DRAFT, designPicks: '' }, 't-1');
        expect(readCreateEventWizardDraft('t-1')?.designPicks).toBe('');
        writeCreateEventWizardDraft(DRAFT);
        expect(readCreateEventWizardDraft()).not.toHaveProperty('designPicks');
    });

    it('clears them all, and nothing else', () => {
        writeCreateEventWizardDraft(DRAFT);
        writeCreateEventWizardDraft(DRAFT, 't-1');
        writeCreateEventWizardDraft(DRAFT, 't-2');
        window.localStorage.setItem('storywall.invitationTrials', '{}');
        clearAllCreateEventWizardDrafts();
        expect(Object.keys(window.localStorage)).toEqual(['storywall.invitationTrials']);
    });
});
