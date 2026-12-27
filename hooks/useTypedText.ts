import { useContext, useState } from 'react';

import { TextEditingContext } from '@/components/saveMyDate/editor/text/TextEditingContext';
import { type TextTarget, textTargetKey } from '@/lib/invitation/textEditing';

// What a design's text says while the host edits: `shown`, which for a heading nobody touched is the design's own words
// and not the ones saved. While it is typed in, those may be on the way to something else, as "Parents" is to
// "Parents of Maria", so whatever the host typed stays as it is until the text is closed.
export function useTypedText(target: TextTarget, saved: string, shown: string): string {
    const edit = useContext(TextEditingContext);
    const isOpen = edit?.activeKey === textTargetKey(target);
    const [last, setLast] = useState({ saved, isTyped: false });
    if (last.saved !== saved || (last.isTyped && !isOpen)) {
        // Typed words are in the box before they are saved. Undone ones are saved first, and may be the design's again.
        setLast({ saved, isTyped: isOpen && edit?.element?.textContent?.trim() === saved.trim() });
    }
    return last.isTyped ? saved : shown;
}
