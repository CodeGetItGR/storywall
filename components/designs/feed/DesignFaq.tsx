import { DesignSection } from '@/components/designs/DesignSection';
import type { SavedDrawing } from '@/components/designs/feed/feedDrawing';
import { faqValues } from '@/lib/designs/values/faq';

// What guests ask, with the answers.
export function DesignFaq({ section, base, words, isEditing }: SavedDrawing<'faq'>) {
    return <DesignSection {...base} values={faqValues(section, words, base.lang, isEditing)} />;
}
