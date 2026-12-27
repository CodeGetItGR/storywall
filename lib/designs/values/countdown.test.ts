import { describe, expect, it } from 'vitest';

import { countdownValues } from '@/lib/designs/values/countdown';
import { COUNTDOWN_ZERO } from '@/lib/invitation/countdown';
import { INVITATION_LABELS } from '@/lib/invitation/labels';

const WORDS = { heading: { el: 'Η παράσταση αρχίζει σε', en: 'The show starts in' }, daysWord: { el: 'ημέρες', en: 'days' } };
const PARTS = { days: '133', hours: '02', mins: '59', secs: '34' };
const shown = (lang: 'el' | 'en', parts = PARTS) => {
    const { texts } = countdownValues(parts, INVITATION_LABELS[lang], WORDS, lang);
    return Object.fromEntries(Object.entries(texts).map(([name, text]) => [name, text.shown]));
};

describe('countdownValues', () => {
    it('gives each number, the app’s own word for it and the design’s, in the guest’s language', () => {
        expect(shown('el')).toEqual({
            ...{ days: '133', hours: '02', minutes: '59', seconds: '34' },
            ...{ daysLabel: 'ΜΕΡΕΣ', hoursLabel: 'ΩΡΕΣ', minutesLabel: 'ΛΕΠΤΑ', secondsLabel: 'ΔΕΥΤ.' },
            ...{ heading: 'Η παράσταση αρχίζει σε', daysWord: 'ημέρες' },
        });
        expect(shown('en')).toMatchObject({ days: '133', daysLabel: 'DAYS', secondsLabel: 'SECS', heading: 'The show starts in', daysWord: 'days' });
    });

    // Also what the server draws, before the page's own clock runs.
    it('shows zeros when there is nothing left', () => {
        expect(shown('el', COUNTDOWN_ZERO)).toMatchObject({ days: '0', hours: '0', minutes: '0', seconds: '0' });
    });

    it('has no list, and nothing to type in', () => {
        const values = countdownValues(PARTS, INVITATION_LABELS.el, WORDS, 'el');
        expect(values.items).toEqual([]);
        expect(Object.values(values.texts).filter(({ path }) => path !== undefined)).toEqual([]);
    });
});
