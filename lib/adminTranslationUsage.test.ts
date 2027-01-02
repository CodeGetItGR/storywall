import { describe, expect, it } from 'vitest';

import { hiddenEventsTranslationUsageFixture, translationUsageFixture } from '@/components/admin/moduleUsage/__fixtures__/translationUsage';
import { translationUsageView } from '@/lib/adminTranslationUsage';

describe('translationUsageView', () => {
    it('groups posts before comments, with language names and formatted counts', () => {
        const view = translationUsageView('en', translationUsageFixture());

        expect(view.monthUsed).toBe('412,300');
        expect(view.monthBudget).toBe('1,900,000');
        expect(view.events).toBe('12');
        expect(view.groups.map((group) => group.kind)).toEqual(['POST', 'COMMENT']);
        expect(view.groups[0].rows[0]).toEqual({
            key: 'POST-el-en',
            languages: 'Greek → English',
            taps: '1,250',
            savedCopyTaps: '900',
            newTranslations: '350',
            charsSent: '61,000',
        });
        expect(view.groups[0].rows[1].languages).toBe('— → Greek');
        expect(view.groups[1].rows[0].languages).toBe('English → Greek');
    });

    it('names languages in the reader’s language', () => {
        expect(translationUsageView('el', translationUsageFixture()).groups[0].rows[0].languages).toBe('Ελληνικά → Αγγλικά');
    });

    it('shows a dash for a suppressed events count', () => {
        expect(translationUsageView('en', hiddenEventsTranslationUsageFixture()).events).toBe('—');
    });
});
