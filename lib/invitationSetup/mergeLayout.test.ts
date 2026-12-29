import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import { defaultFeedLayout } from '@/lib/feedLayout';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createSection } from '@/lib/invitation/newSection';
import { mergeSetupChanges } from '@/lib/invitationSetup/mergeLayout';

const section = (type: 'faq' | 'invitation' | 'gallery', id = type as string) => createSection(type, 'WEDDING', () => id);
const base = defaultFeedLayout({ sections: [section('invitation'), section('faq')] });
const write = (document: InvitationDocument, text: string) =>
    produce(document, (draft) => {
        const found = draft.sections.find((item) => item.type === 'invitation');
        if (found?.type === 'invitation') found.data.text = text;
    });
const ids = (document: InvitationDocument) => document.sections.map((item) => item.id);

describe('mergeSetupChanges', () => {
    it("puts the wizard's changes on the newer invitation and keeps its own", () => {
        const latest = produce(base, (draft) => {
            draft.themeId = 'gamos-004';
            draft.sections.reverse();
            const faq = draft.sections.find((item) => item.type === 'faq');
            if (faq) faq.visible = false;
        });
        const merged = mergeSetupChanges(base, write(base, 'Ελάτε'), latest);
        expect(merged.themeId).toBe('gamos-004');
        expect(ids(merged)).toEqual(ids(latest));
        expect(merged.sections.find((item) => item.type === 'faq')?.visible).toBe(false);
        expect(merged.sections.find((item) => item.type === 'invitation')?.data).toEqual({ text: 'Ελάτε' });
    });

    it('adds a new section after the one it follows', () => {
        const draft = produce(base, (next) => {
            const at = next.sections.findIndex((item) => item.id === 'invitation');
            next.sections.splice(at + 1, 0, section('gallery') as never);
        });
        const merged = mergeSetupChanges(base, draft, base);
        expect(ids(merged)).toEqual(ids(draft));
    });

    it('brings back a section the wizard filled in and someone else deleted', () => {
        const latest = { ...base, sections: base.sections.filter((item) => item.id !== 'invitation') };
        const merged = mergeSetupChanges(base, write(base, 'Ελάτε'), latest);
        expect(ids(merged).sort()).toEqual(ids(base).sort());
    });

    it('takes out what the wizard took out, but not what someone else has changed since', () => {
        const draft = { ...base, sections: base.sections.filter((item) => item.type !== 'faq') };
        expect(ids(mergeSetupChanges(base, draft, write(base, 'Ελάτε')))).toEqual(ids(draft));

        const changed = produce(base, (next) => {
            const faq = next.sections.find((item) => item.type === 'faq');
            if (faq?.type === 'faq') faq.data.items[0].question = 'Parking?';
        });
        expect(mergeSetupChanges(base, draft, changed)).toEqual(changed);
    });

    it('changes nothing without changes', () => {
        expect(mergeSetupChanges(base, base, base)).toEqual(base);
    });
});
