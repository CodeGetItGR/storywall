'use client';

import { type RefObject, useEffect, useRef } from 'react';

import type { InvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';

const FIELD = '[data-setup-body] :is(input:not([type=hidden], .sr-only), textarea)';

// Where the cursor goes as the setup wizard moves: an extra's first field when its form opens, its tile when it
// closes, and otherwise the new step's title, so it is read out and Tab goes on from there.
export function useInvitationSetupFocus(root: RefObject<HTMLElement | null>, { index, form, ready, current }: InvitationSetupWizard) {
    const before = useRef({ index, form, ready });

    useEffect(() => {
        const was = before.current;
        if (was.index === index && was.form === form && was.ready === ready) return;
        before.current = { index, form, ready };
        const find = (selector: string) => root.current?.querySelector<HTMLElement>(selector) ?? null;
        const title = find('[data-setup-title]');
        const target = ready ? find('[data-setup-see]') : form ? find(FIELD) : was.form && current ? find(`[data-setup-tile="${current}"]`) : null;
        (target ?? title)?.focus({ preventScroll: !form });
    }, [current, form, index, ready, root]);
}
