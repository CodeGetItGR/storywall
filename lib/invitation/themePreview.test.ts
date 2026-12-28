import { describe, expect, it } from 'vitest';

import { circusTheme } from '@/components/designs/feed/designedFeedData';
import { keptDesign } from '@/components/designs/proof/keptDesign';
import { THEME_PUBLIC_DTO } from '@/lib/invitation/__fixtures__/themePublicDto';
import { invitationThemeEndpoint, previewThemeSlug, readThemePreview } from '@/lib/invitation/themePreview';

describe('The theme a preview link names', () => {
    it('is undefined without ?theme and the slug when it is one', () => {
        expect(previewThemeSlug({})).toBeUndefined();
        expect(previewThemeSlug({ theme: 'template-1-copy-4' })).toBe('template-1-copy-4');
    });

    it('is null for anything the backend could never have as a slug', () => {
        for (const theme of ['', 'Γάμος', 'a/b', '-a', 'a--b', 'A', 'a'.repeat(121)]) expect(previewThemeSlug({ theme })).toBeNull();
        expect(previewThemeSlug({ theme: ['a', 'b'] })).toBeNull();
    });

    it('is fetched from the public catalogue', () => {
        expect(invitationThemeEndpoint('template-1-copy-4')).toBe('/api/invitation-themes/template-1-copy-4');
        expect(invitationThemeEndpoint('to-tsirko', { designs: true })).toBe('/api/invitation-themes/to-tsirko?designs=true');
    });
});

describe('Reading a theme for the renderer', () => {
    it("takes its design and starting invitation, and resolves its images from the theme's URLs", () => {
        const preview = readThemePreview(THEME_PUBLIC_DTO);
        expect(preview.theme.colors.primary).toBe('#c9a96e');
        expect(preview.document.sections.map((section) => section.type)).toEqual(['top', 'invitation', 'coupleNames', 'date', 'footer']);
        expect(preview.media('smd-top')).toBe('/images/venue.png');
        expect(preview.media('unknown')).toBeUndefined();
    });

    it("takes how light the theme's backgrounds are, and copes with a backend that doesn't say", () => {
        const slotTones = { top: { mean: 0.8, dark: 0.7, light: 0.9 }, content: null, extra: null };
        expect(readThemePreview({ ...THEME_PUBLIC_DTO, slotTones }).slotTones).toEqual(slotTones);
        expect(readThemePreview(THEME_PUBLIC_DTO).slotTones).toBeNull();
    });

    it('takes what a design made of files is drawn from (KAN-363), with its fonts as CSS names them', () => {
        const preview = readThemePreview(circusTheme);
        expect(preview.design).toEqual({ slug: 'to-tsirko', pack: keptDesign.pack, urls: keptDesign.urls });
        expect(preview.document).toMatchObject({ themeId: 'design-circus', sections: [] });
        expect(preview.theme.fonts.title).toBe("'Playpen Sans','Playpen Sans Fallback',sans-serif");
        expect(readThemePreview(THEME_PUBLIC_DTO).design).toBeNull();
    });

    it('throws for a design the renderer cannot draw', () => {
        expect(() => readThemePreview({ ...THEME_PUBLIC_DTO, design: { colors: {} } })).toThrow();
    });
});
