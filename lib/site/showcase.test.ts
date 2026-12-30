import { describe, expect, it } from 'vitest';

import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { nextShowcasePick, showcaseOccasions } from '@/lib/site/showcase';

function theme(eventType: string, slug: string): InvitationThemeCardDto {
    return { slug, name: slug, eventType, cardColor: null, cardThumbUrl: null };
}

describe('showcaseOccasions', () => {
    it('keeps only the event types with a design, in the page order', () => {
        const occasions = showcaseOccasions([theme('BIRTHDAY', 'cake'), theme('WEDDING', 'olive'), theme('BIRTHDAY', 'party')]);
        expect(occasions.map(({ eventType, themes }) => [eventType, themes.map(({ slug }) => slug)])).toEqual([
            ['WEDDING', ['olive']],
            ['BIRTHDAY', ['cake', 'party']],
        ]);
    });

    it('leaves out an event type the page has no name for', () => {
        expect(showcaseOccasions([theme('CORPORATE', 'gala')])).toEqual([]);
        expect(showcaseOccasions([])).toEqual([]);
    });
});

describe('nextShowcasePick', () => {
    const occasions = showcaseOccasions([theme('WEDDING', 'olive'), theme('WEDDING', 'swan'), theme('BAPTISM', 'boat')]);

    it('goes round the event types and continues each where it stopped', () => {
        const slugs: string[] = [];
        let pick = { occasion: 0, theme: 0 };
        let seen: readonly number[] = [];
        for (let turn = 0; turn < 5; turn += 1) {
            slugs.push(occasions[pick.occasion].themes[pick.theme].slug);
            ({ pick, seen } = nextShowcasePick(occasions, pick, seen));
        }
        expect(slugs).toEqual(['olive', 'boat', 'swan', 'boat', 'olive']);
    });

    it('goes through the designs of a single event type', () => {
        const one = occasions.slice(0, 1);
        expect(nextShowcasePick(one, { occasion: 0, theme: 0 }, []).pick).toEqual({ occasion: 0, theme: 1 });
        expect(nextShowcasePick(one, { occasion: 0, theme: 1 }, []).pick).toEqual({ occasion: 0, theme: 0 });
    });
});
