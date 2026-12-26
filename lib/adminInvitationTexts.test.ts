import { describe, expect, it } from 'vitest';

import {
    type AdminInvitationTextDto,
    bodyMaxOf,
    buildInvitationTextCreate,
    buildInvitationTextPatch,
    draftFromText,
    groupInvitationTexts,
    nextInvitationTextSortOrder,
    textsOfKind,
    validateInvitationTextDraft,
} from '@/lib/adminInvitationTexts';

const TEXT: AdminInvitationTextDto = {
    id: 't1',
    kind: 'INVITATION',
    eventType: 'WEDDING',
    language: 'el',
    label: 'Formal',
    body: 'Με χαρά σας προσκαλούμε\nστον γάμο μας',
    sortOrder: 1,
};

// Sorted as the list comes: event type, language, then sort order.
const TEXTS: AdminInvitationTextDto[] = [
    { ...TEXT, id: 'b1', eventType: 'BAPTISM', sortOrder: 0 },
    { ...TEXT, id: 'b2', eventType: 'BAPTISM', sortOrder: 4 },
    { ...TEXT, id: 'b3', eventType: 'BAPTISM', language: 'en', sortOrder: 9 },
    TEXT,
];

describe('draftFromText', () => {
    it('starts a new text in Greek, on the first event type on offer', () => {
        expect(draftFromText(null)).toEqual({ kind: 'INVITATION', eventType: '', language: 'el', label: '', body: '' });
    });
});

describe('validateInvitationTextDraft', () => {
    it('needs an event type, a label of 1 to 100 and a text of 1 to 2,000 characters', () => {
        const draft = draftFromText(TEXT);
        expect(validateInvitationTextDraft(draft, 'WEDDING')).toEqual({});
        expect(validateInvitationTextDraft(draft, '')).toEqual({ eventType: true });
        expect(validateInvitationTextDraft({ ...draft, label: 'x'.repeat(101), body: '  ' }, 'WEDDING')).toEqual({ label: true, body: true });
        expect(validateInvitationTextDraft({ ...draft, body: 'x'.repeat(2000) }, 'WEDDING')).toEqual({});
        expect(validateInvitationTextDraft({ ...draft, body: 'x'.repeat(2001) }, 'WEDDING')).toEqual({ body: true });
    });
});

describe('groupInvitationTexts', () => {
    it('groups the texts by event type and language, in the list order', () => {
        expect(groupInvitationTexts(TEXTS).map((group) => [group.key, group.texts.map((text) => text.id)])).toEqual([
            ['BAPTISM:el', ['b1', 'b2']],
            ['BAPTISM:en', ['b3']],
            ['WEDDING:el', ['t1']],
        ]);
    });
});

describe('nextInvitationTextSortOrder', () => {
    it('is one past the last text of the same event type and language', () => {
        expect(nextInvitationTextSortOrder(TEXTS, 'INVITATION', 'BAPTISM', 'el')).toBe(5);
        expect(nextInvitationTextSortOrder(TEXTS, 'INVITATION', 'BAPTISM', 'en')).toBe(10);
        expect(nextInvitationTextSortOrder(TEXTS, 'INVITATION', 'BIRTHDAY', 'el')).toBe(0);
    });
});

describe('buildInvitationTextCreate', () => {
    it('keeps the line breaks, trims the ends, and puts the text last in its group', () => {
        expect(buildInvitationTextCreate({ ...draftFromText(null), label: ' Formal ', body: '\nLine one\nLine two\n' }, 'BAPTISM', TEXTS)).toEqual({
            kind: 'INVITATION',
            eventType: 'BAPTISM',
            language: 'el',
            label: 'Formal',
            body: 'Line one\nLine two',
            sortOrder: 5,
        });
    });
});

describe('buildInvitationTextPatch', () => {
    it('sends only what changed', () => {
        expect(buildInvitationTextPatch(TEXT, draftFromText(TEXT), 'WEDDING', TEXTS)).toEqual({});
        expect(buildInvitationTextPatch(TEXT, { ...draftFromText(TEXT), label: 'Warm' }, 'WEDDING', TEXTS)).toEqual({ label: 'Warm' });
    });

    it('puts a text moved to another event type or language last in its new group', () => {
        expect(buildInvitationTextPatch(TEXT, { ...draftFromText(TEXT), language: 'en' }, 'BAPTISM', TEXTS)).toEqual({
            eventType: 'BAPTISM',
            language: 'en',
            sortOrder: 10,
        });
        expect(buildInvitationTextPatch(TEXT, draftFromText(TEXT), 'BAPTISM', TEXTS)).toEqual({ eventType: 'BAPTISM', sortOrder: 5 });
    });
});

describe('ready-made texts by kind (KAN-344)', () => {
    it('caps photo prompts at 80 characters', () => {
        expect(bodyMaxOf('PHOTO_PROMPT')).toBe(80);
        expect(bodyMaxOf('INVITATION')).toBe(2000);
        const draft = { ...draftFromText(null, 'PHOTO_PROMPT'), label: 'x', body: 'α'.repeat(81) };
        expect(validateInvitationTextDraft(draft, 'WEDDING').body).toBe(true);
        expect(validateInvitationTextDraft({ ...draft, body: 'α'.repeat(80) }, 'WEDDING').body).toBeUndefined();
    });

    it('starts a new text on the kind the list shows', () => {
        expect(draftFromText(null, 'PHOTO_PROMPT').kind).toBe('PHOTO_PROMPT');
        expect(draftFromText({ ...TEXT, kind: 'INVITATION' }, 'PHOTO_PROMPT').kind).toBe('INVITATION');
    });

    it('lists one kind', () => {
        const texts = [TEXT, { ...TEXT, id: 'b', kind: 'PHOTO_PROMPT' as const }];
        expect(textsOfKind(texts, 'PHOTO_PROMPT').map((item) => item.id)).toEqual(['b']);
    });

    it('puts a new text last among its kind, event type and language', () => {
        const texts: AdminInvitationTextDto[] = [{ ...TEXT, sortOrder: 4 }, { ...TEXT, id: 'p', kind: 'PHOTO_PROMPT', sortOrder: 1 }];
        const draft = { ...draftFromText(null, 'PHOTO_PROMPT'), label: 'x', body: 'y' };
        expect(buildInvitationTextCreate(draft, 'WEDDING', texts)).toMatchObject({ kind: 'PHOTO_PROMPT', sortOrder: 2 });
    });

    it('sends a kind change, and moves the text last in its new group', () => {
        const texts: AdminInvitationTextDto[] = [TEXT, { ...TEXT, id: 'p', kind: 'PHOTO_PROMPT', sortOrder: 3 }];
        const patch = buildInvitationTextPatch(TEXT, { ...draftFromText(TEXT), kind: 'PHOTO_PROMPT' }, 'WEDDING', texts);
        expect(patch).toEqual({ kind: 'PHOTO_PROMPT', sortOrder: 4 });
    });
});
