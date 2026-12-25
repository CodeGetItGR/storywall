import { createTranslator, type Messages } from 'next-intl';
import { describe, expect, it } from 'vitest';

import el from '@/messages/el.json';
import en from '@/messages/en.json';

// The name the admin's Create add-on form starts with (usePlanEditorUnlocks), filled from the module's
// nominative name.
function defaultAddonName(locale: 'en' | 'el', module: string) {
    const t = createTranslator({ locale, messages: (locale === 'en' ? en : el) as Messages, namespace: 'AdminPage' });
    return t('plans.modules.defaultAddonName', { module });
}

describe('defaultAddonName', () => {
    // KAN-250: "Ξεκλείδωμα Ηλεκτρονική πρόσκληση" put the nominative where Greek needs the genitive.
    it('reads correctly in Greek with the nominative module name', () => {
        expect(defaultAddonName('el', 'Ηλεκτρονική πρόσκληση')).toBe('Ξεκλείδωμα: Ηλεκτρονική πρόσκληση');
        expect(defaultAddonName('el', 'Θέμα')).toBe('Ξεκλείδωμα: Θέμα');
    });

    it('keeps the English name', () => {
        expect(defaultAddonName('en', 'Invitation')).toBe('Invitation unlock');
    });
});
