import { useCallback, useMemo, useState } from 'react';

import { type PricedExtrasSource, usePricedExtras } from '@/hooks/usePricedExtras';
import type { EventWriter } from '@/lib/eventWriter';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { TrialExtra } from '@/lib/invitationTrial/types';

type SetupPricedInput = {
    priced: PricedExtrasSource | null;
    document: InvitationDocument;
    setBlock: Parameters<typeof usePricedExtras>[2];
    writer?: EventWriter;
};

const NONE: readonly TrialExtra[] = [];
const samePicks = (a: readonly TrialExtra[], b: readonly TrialExtra[]) => a.length === b.length && a.every((id) => b.includes(id));

// The extras that cost more, in the setup wizard's last step. What a visitor picks waits here until the step is saved.
export function useInvitationSetupPriced({ priced, document, setBlock, writer }: SetupPricedInput) {
    const stored = priced?.kind === 'trial' ? priced.extras : NONE;
    const [picked, setPicked] = useState(stored);
    const source = useMemo<PricedExtrasSource | null>(
        () => (priced?.kind === 'trial' ? { ...priced, extras: picked, setExtras: setPicked } : priced),
        [picked, priced],
    );
    const { heading, items, total, onPick } = usePricedExtras(source, document, setBlock);
    const dirty = !samePicks(picked, stored);

    // Saves the picks together with the rest of the step.
    const saveWith = useCallback(
        async (saveRest: () => Promise<void>) => {
            if (priced?.kind !== 'trial' || !writer || !dirty) return saveRest();
            priced.setExtras([...picked]);
            try {
                await saveRest();
                // Waits for the picks also when the rest had nothing to save.
                await writer.saveEvent({});
            } catch (cause) {
                // Not stored: the next try sends them again, and Skip leaves what there was.
                priced.setExtras([...stored]);
                throw cause;
            }
        },
        [dirty, picked, priced, stored, writer],
    );
    const restore = useCallback(() => setPicked(stored), [stored]);

    return { heading, items, total, onPick, dirty, saveWith, restore };
}
