import { defaultLocale } from '@/i18n/config';
import en from '@/messages/en.json';

// next-intl/server for stories, where server components render in the browser (see main.ts).
export { getTranslations } from '@/components/occasions/wedding/__fixtures__/intlServerMock';

export const getLocale = async () => defaultLocale;
export const getMessages = async () => en;
