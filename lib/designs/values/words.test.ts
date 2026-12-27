import { expect, it } from 'vitest';

import { ownTexts } from '@/lib/designs/values/words';

it('gives a section the design’s own texts in one language, and nowhere to save them', () => {
    const words = { heading: { el: 'Ο θίασός μας', en: 'Our troupe' }, hint: { el: 'Πατήστε τους!', en: 'Tap them!' } };
    expect(ownTexts(words, 'el')).toEqual({ heading: { shown: 'Ο θίασός μας' }, hint: { shown: 'Πατήστε τους!' } });
    expect(ownTexts(words, 'en').hint).toEqual({ shown: 'Tap them!' });
    expect(ownTexts({}, 'en')).toEqual({});
});
