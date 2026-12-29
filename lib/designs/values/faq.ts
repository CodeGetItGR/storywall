import type { DesignWords } from '@/lib/designs/format';
import type { DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import { faqItemHasContent } from '@/lib/invitation/listContent';
import type { InvitationSection } from '@/lib/invitation/sections';

type FaqSection = Extract<InvitationSection, { type: 'faq' }>;

// The questions with their answers. The host sees every one, guests the ones with a question.
export function faqValues(section: FaqSection, words: Record<string, DesignWords>, lang: 'el' | 'en', isEditing: boolean): DesignValues {
    const items = section.data.items
        .filter((item) => isEditing || faqItemHasContent(item))
        .map(({ id, question, answer }) => ({
            id,
            texts: { question: { shown: question, path: `items.${id}.question` }, answer: { shown: answer, path: `items.${id}.answer` } },
        }));
    return { texts: ownTexts(words, lang, section), items };
}
