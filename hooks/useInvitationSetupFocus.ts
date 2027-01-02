'use client';

import { type RefObject, useEffect, useRef } from 'react';

import type { InvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';

const SETUP_TITLE = '[data-setup-title]';

// Where it goes as the wizard opens.
export const setupTitle = () => window.document.querySelector<HTMLElement>(SETUP_TITLE);

// Where the focus goes as the setup wizard moves: an extra's tile when its form closes, and otherwise the new title, so it is
// read out and Tab goes on from there. Never a field: that would open the phone keyboard over the page before the host has
// seen it (owner, 2026-12-25).
export function useInvitationSetupFocus(root: RefObject<HTMLElement | null>, { index, form, ready, current }: InvitationSetupWizard) {
    const before = useRef({ index, form, ready });

    useEffect(() => {
        const was = before.current;
        if (was.index === index && was.form === form && was.ready === ready) return;
        before.current = { index, form, ready };
        const find = (selector: string) => root.current?.querySelector<HTMLElement>(selector) ?? null;
        const target = ready ? find('[data-setup-main]') : !form && was.form && current ? find(`[data-setup-tile="${current}"]`) : null;
        (target ?? find(SETUP_TITLE))?.focus({ preventScroll: true });
    }, [current, form, index, ready, root]);
}
