import { DesignSection } from '@/components/designs/DesignSection';
import type { SavedDrawing } from '@/components/designs/feed/feedDrawing';
import { dressCodeValues } from '@/lib/designs/values/dressCode';

// What guests are asked to wear: a note and the colours.
export function DesignDressCode({ section, base, words }: SavedDrawing<'dressCode'>) {
    return <DesignSection {...base} values={dressCodeValues(section, words, base.lang)} />;
}
