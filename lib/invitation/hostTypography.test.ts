import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import type { InvitationDocument } from '@/lib/invitation/document';
import {
    applyHostTypographyPreset,
    feedTypographyPreviewCopy,
    hostTypographyPreset,
    hostTypographyTheme,
    themeWithHostTypography,
    typographyPreviewCopy,
} from '@/lib/invitation/hostTypography';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { TypographyPresetOption } from '@/lib/invitation/themeEditing';

const CLASSIC: TypographyPresetOption = { id: 'classic', name: 'Classic', titleFont: 'Cinzel', bodyFont: 'Lora', buttonFont: 'Lato' };
const PLAIN: TypographyPresetOption = { id: 'plain', name: 'Plain', titleFont: 'Georgia', bodyFont: 'Arial', buttonFont: null };

function withPreset(id: string | undefined): InvitationDocument {
    return { ...SAMPLE_DOCUMENT, overrides: id ? { typographyPresetId: id } : {} };
}

describe('hostTypographyPreset', () => {
    it('finds the pairing the invitation names among the offered ones', () => {
        expect(hostTypographyPreset(withPreset('classic'), [PLAIN, CLASSIC])).toBe(CLASSIC);
    });

    it('is undefined with no pairing, or one no longer offered', () => {
        expect(hostTypographyPreset(withPreset(undefined), [CLASSIC])).toBeUndefined();
        expect(hostTypographyPreset(withPreset('hidden'), [CLASSIC])).toBeUndefined();
    });
});

describe('themeWithHostTypography', () => {
    it('gives the theme the pairing fonts and makes them the base', () => {
        const theme = themeWithHostTypography({ ...SAMPLE_THEME, fonts: { title: 'Arial', body: 'Arial', button: 'Arial' } }, CLASSIC);
        expect(theme.fonts).toEqual({ title: 'Cinzel', body: 'Lora', button: 'Lato' });
        expect(theme.typographyPresetId).toBe('classic');
    });

    it('drops the button font when the pairing has none', () => {
        const theme = themeWithHostTypography({ ...SAMPLE_THEME, fonts: { title: 'Arial', body: 'Arial', button: 'Arial' } }, PLAIN);
        expect(theme.fonts).toEqual({ title: 'Georgia', body: 'Arial' });
    });

    it('leaves the theme as it is without a pairing', () => {
        expect(themeWithHostTypography(SAMPLE_THEME, undefined)).toBe(SAMPLE_THEME);
    });
});

describe('applyHostTypographyPreset', () => {
    it('names the pairing and clears the fonts set on single texts, keeping the rest', () => {
        const contact = { ...SAMPLE_SECTIONS.contact, data: { ...SAMPLE_SECTIONS.contact.data, font: 'Lora', size: 18 } };
        const document = { ...SAMPLE_DOCUMENT, overrides: { textColor: '#111111' }, sections: [contact] } as InvitationDocument;

        const next = produce(document, (draft) => applyHostTypographyPreset(draft, 'classic'));

        expect(next.overrides).toEqual({ textColor: '#111111', typographyPresetId: 'classic' });
        const data = next.sections[0].data as Record<string, unknown>;
        expect(data.font).toBeUndefined();
        expect(data.size).toBe(18);
    });
});

describe('typographyPreviewCopy', () => {
    it('takes the title on the top section and the written-out date', () => {
        const names = { id: 'e1', kind: 'text' as const, role: 'title' as const, text: 'Μαρία & Νίκος', style: {} };
        const date = { ...names, id: 'e2', role: 'subtitle' as const, text: '12 Ιουνίου 2027' };
        const top = { ...SAMPLE_SECTIONS.top, elements: [date, names] };
        const document = { ...SAMPLE_DOCUMENT, sections: [top, SAMPLE_SECTIONS.date] } as InvitationDocument;
        const copy = typographyPreviewCopy(document);
        expect(copy.title).toBe('Μαρία & Νίκος');
        expect(copy.body).toMatch(/2026/);
    });

    it('is empty for an invitation without a top section or date', () => {
        expect(typographyPreviewCopy({ ...SAMPLE_DOCUMENT, sections: [] })).toEqual({ title: null, body: null });
    });
});

describe('hostTypographyTheme', () => {
    it('takes the fonts of the pairing the invitation names', () => {
        expect(hostTypographyTheme(withPreset('plain'), SAMPLE_THEME, [CLASSIC, PLAIN]).fonts).toEqual({ title: 'Georgia', body: 'Arial' });
    });

    it('keeps the theme as it is without a pairing, or with one no longer offered', () => {
        expect(hostTypographyTheme(withPreset(undefined), SAMPLE_THEME, [CLASSIC])).toBe(SAMPLE_THEME);
        expect(hostTypographyTheme(withPreset('gone'), SAMPLE_THEME, [CLASSIC])).toBe(SAMPLE_THEME);
    });
});

describe('feedTypographyPreviewCopy', () => {
    it("draws the event's title and its long date, in the page's language", () => {
        expect(feedTypographyPreviewCopy('  Maria & Nikos ', '2027-07-12T18:30', 'en')).toEqual({ title: 'Maria & Nikos', body: 'Monday, 12 July 2027' });
        expect(feedTypographyPreviewCopy('Γάμος', '2027-07-12T18:30', 'el').body).toBe('Δευτέρα 12 Ιουλίου 2027');
    });

    it('is empty without a title or a date', () => {
        expect(feedTypographyPreviewCopy('   ', null, 'el')).toEqual({ title: null, body: null });
    });
});
