import { describe, expect, it } from 'vitest';

import type { FeedLayoutDto } from '@/lib/api/types';
import { moveSectionGraduatesToCover } from '@/lib/feedGraduates';
import { defaultFeedLayout, readFeedLayout } from '@/lib/feedLayout';
import type { InvitationDocument } from '@/lib/invitation/document';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

const graduate = (id: string, name: string) => ({ id, name, degree: 'Πτυχίο Νομικής', university: 'ΑΠΘ' });
const maria = graduate('g1', 'Μαρία');
const nikos = graduate('g2', 'Νίκος');

// A graduates section saved before KAN-306, with its own list and a styled name.
const oldSection = {
    ...SAMPLE_SECTIONS.graduates,
    data: { title: 'Οι απόφοιτοί μας', style: 'cap', graduates: [maria, nikos] },
    textStyles: { title: { bold: true }, 'graduates.g1.name': { italic: true } },
} as InvitationSection;

function layoutWith(...extra: InvitationSection[]): InvitationDocument {
    const base = defaultFeedLayout();
    return { ...base, sections: [...base.sections, ...extra] };
}

const find = (document: InvitationDocument, type: InvitationSection['type']) => document.sections.find((section) => section.type === type)!;

describe('moveSectionGraduatesToCover', () => {
    it("moves a graduates section's list and its text styles to the cover", () => {
        const moved = moveSectionGraduatesToCover(layoutWith(oldSection));
        const cover = find(moved, 'feedCover');
        const section = find(moved, 'graduates');
        expect(cover.data).toEqual({ graduates: [maria, nikos] });
        expect(cover.textStyles).toEqual({ 'graduates.g1.name': { italic: true } });
        expect(section.data).toEqual({ title: 'Οι απόφοιτοί μας', style: 'cap' });
        expect(section.textStyles).toEqual({ title: { bold: true } });
    });

    it('leaves the document as it is when the cover already has graduates', () => {
        const base = layoutWith(oldSection);
        const document = {
            ...base,
            sections: base.sections.map((section) =>
                section.type === 'feedCover' ? ({ ...section, data: { graduates: [graduate('g9', 'Ελένη')] } } as InvitationSection) : section,
            ),
        };
        expect(moveSectionGraduatesToCover(document)).toBe(document);
    });

    it('leaves a layout without a graduates section as it is', () => {
        const document = defaultFeedLayout();
        expect(moveSectionGraduatesToCover(document)).toBe(document);
    });

    it('leaves a graduates section without its own list as it is', () => {
        const document = layoutWith(SAMPLE_SECTIONS.graduates as InvitationSection);
        expect(moveSectionGraduatesToCover(document)).toBe(document);
    });

    it('runs when the feed reads a saved layout', () => {
        const dto: FeedLayoutDto = {
            themeSlug: null,
            revision: 1,
            document: layoutWith(oldSection),
            design: null,
            imageUrls: {},
            updatedAt: '2026-11-29T10:00:00Z',
        };
        const { document } = readFeedLayout(dto, null);
        expect(find(document, 'feedCover').data).toEqual({ graduates: [maria, nikos] });
        expect(find(document, 'graduates').data).not.toHaveProperty('graduates');
    });
});
