import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import { defaultFeedLayout } from '@/lib/feedLayout';
import { photoPromptTexts, readyTextLanguage, setInvitationText } from '@/lib/invitation/readyTexts';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

describe('readyTextLanguage', () => {
    it('reads English for an English app and Greek otherwise', () => {
        expect(readyTextLanguage('en')).toBe('en');
        expect(readyTextLanguage('el')).toBe('el');
        expect(readyTextLanguage('fr')).toBe('el');
    });
});

describe('photoPromptTexts', () => {
    it('keeps only the texts marked as photo prompts, in their order', () => {
        const texts = [
            { id: 'p-2', kind: 'PHOTO_PROMPT' as const, body: 'Η τούρτα' },
            { id: 'i-1', kind: 'INVITATION' as const, body: 'Σας προσκαλούμε' },
            { id: 'p-1', kind: 'PHOTO_PROMPT' as const, body: 'Ο πρώτος χορός' },
        ];
        expect(photoPromptTexts(texts).map((text) => text.id)).toEqual(['p-2', 'p-1']);
    });

    it('keeps none of the texts a server from before KAN-344 sends, which have no kind', () => {
        expect(photoPromptTexts([{ id: 'i-1', body: 'Σας προσκαλούμε' }])).toEqual([]);
    });
});

describe('setInvitationText', () => {
    const invitation = { ...(SAMPLE_SECTIONS.invitation as InvitationSection), id: 'inv' };
    const dressCode = { ...(SAMPLE_SECTIONS.dressCode as InvitationSection), id: 'dress' };
    const base = defaultFeedLayout();
    const document = { ...base, sections: [...base.sections, invitation, dressCode] };

    it("replaces the invitation text section's text, line breaks kept", () => {
        const next = produce(document, setInvitationText('inv', 'Πρώτη\nΔεύτερη'));
        const section = next.sections.find((item) => item.id === 'inv');
        expect(section?.type === 'invitation' && section.data.text).toBe('Πρώτη\nΔεύτερη');
    });

    it('leaves any other section alone', () => {
        const next = produce(document, setInvitationText('dress', 'x'));
        expect(next).toBe(document);
    });
});
