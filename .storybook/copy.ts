import type { Globals } from 'storybook/internal/types';

import el from '@/messages/el.json';
import en from '@/messages/en.json';

import { traceMessages } from './messageTrace';

// The catalog for the language picked in the toolbar, so a play function can
// find text in either language.
export function copyFor(globals: Globals): typeof en {
    return globals.locale === 'el' ? traceMessages(el as typeof en, 'el') : traceMessages(en, 'en');
}
