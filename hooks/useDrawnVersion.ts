import { useContext, useState } from 'react';

import { TextEditingContext } from '@/components/saveMyDate/editor/text/TextEditingContext';
import type { DesignPack } from '@/lib/designs/format';

type DesignVersion = { pack: DesignPack; urls: Readonly<Record<string, string>> };

// The version of a design to draw. Another one is drawn from the start, and the caret of a host who is typing would jump.
// So it waits until the text is closed. Another design, picked while a text is open, doesn't.
export function useDrawnVersion(pack: DesignVersion['pack'], urls: DesignVersion['urls']): DesignVersion {
    const isTyping = Boolean(useContext(TextEditingContext)?.active);
    const [drawn, setDrawn] = useState({ pack, urls });
    if (isTyping && drawn.pack.name === pack.name && drawn.pack.id !== pack.id) return drawn;
    if (drawn.pack !== pack || drawn.urls !== urls) setDrawn({ pack, urls });
    return { pack, urls };
}
