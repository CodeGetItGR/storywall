import { describe, expect, it } from 'vitest';

import { designFontFamily, unknownFonts } from '@/lib/designs/fonts';
import type { InvitationFontDto } from '@/lib/invitation/uploadedFonts';

const uploaded: InvitationFontDto[] = [{ key: 'balloon', familyName: 'Balloon Greek', fallback: 'sans-serif', url: '/x.woff2' }];

describe('unknownFonts', () => {
    it('knows the built-in fonts, the one only designs use, and those uploaded in admin', () => {
        expect(unknownFonts({ title: 'Playpen Sans', body: 'Josefin Sans' }, [])).toEqual([]);
        expect(unknownFonts({ title: 'Source Serif Pro', body: 'Balloon Greek' }, uploaded)).toEqual([]);
    });

    it('names the others, each once', () => {
        expect(unknownFonts({ title: 'Balloon Greek', body: 'Comic Neue' }, [])).toEqual(['Balloon Greek', 'Comic Neue']);
        expect(unknownFonts({ title: 'Comic Neue', body: 'Comic Neue' }, uploaded)).toEqual(['Comic Neue']);
    });
});

describe('designFontFamily', () => {
    it.each([
        ['Playpen Sans', "'Playpen Sans','Playpen Sans Fallback',sans-serif"],
        ['Josefin Sans', "'Josefin Sans',sans-serif"],
        ['Lora', 'Lora,serif'],
        ['Source Serif Pro', "'Source Serif Pro',serif"],
        ['Balloon Greek', "'Balloon Greek',sans-serif"],
    ])('names %s with what stands in for it', (name, css) => {
        expect(designFontFamily(name, uploaded)).toBe(css);
    });
});
