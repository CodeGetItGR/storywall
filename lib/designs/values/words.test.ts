import { expect, it } from 'vitest';

import { ownTexts } from '@/lib/designs/values/words';
import { newFeedBlock } from '@/lib/feedLayout';

const WORDS = { heading: { el: 'Ο θίασός μας', en: 'Our troupe' }, hint: { el: 'Πατήστε τους!', en: 'Tap them!' } };

it('gives a section the design’s own texts in one language, and nowhere to save them without the saved section', () => {
    expect(ownTexts(WORDS, 'el')).toEqual({ heading: { shown: 'Ο θίασός μας' }, hint: { shown: 'Πατήστε τους!' } });
    expect(ownTexts(WORDS, 'en').hint).toEqual({ shown: 'Tap them!' });
    expect(ownTexts({}, 'en')).toEqual({});
});

it('says where each text is saved, what stands there once it is emptied, and shows what the host wrote over it in every language', () => {
    const section = newFeedBlock('feedRsvp');
    expect(ownTexts(WORDS, 'en', section)).toEqual({
        heading: { shown: 'Our troupe', path: 'texts.heading', hint: 'Our troupe' },
        hint: { shown: 'Tap them!', path: 'texts.hint', hint: 'Tap them!' },
    });
    expect(ownTexts(WORDS, 'en', { ...section, texts: { hint: 'Ελάτε!' } }).hint).toMatchObject({ shown: 'Ελάτε!', path: 'texts.hint' });
    expect(ownTexts(WORDS, 'el', { ...section, texts: { hint: '' } }).hint).toEqual({ shown: '', path: 'texts.hint', hint: 'Πατήστε τους!' });
    expect(ownTexts({}, 'el', section)).toEqual({});
});
