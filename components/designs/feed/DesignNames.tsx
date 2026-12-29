import { DesignSection } from '@/components/designs/DesignSection';
import type { SavedDrawing } from '@/components/designs/feed/feedDrawing';
import { namesValues } from '@/lib/designs/values/names';

// The couple's names.
export function DesignNames({ section, base, words }: SavedDrawing<'coupleNames'>) {
    return <DesignSection {...base} values={namesValues(section, words, base.lang)} />;
}
