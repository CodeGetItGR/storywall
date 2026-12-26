import { cleanup, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedModeSwitchTip } from '@/components/feed/layout/FeedModeSwitchTip';
import type { FeedModeSwitchTipState } from '@/hooks/useFeedModeSwitchTip';
import { MODE_SWITCH_TIP_STEPS } from '@/lib/feedMode';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

afterEach(cleanup);

function tip(open: boolean, close = vi.fn()): FeedModeSwitchTipState {
    return {
        isOpen: open,
        step: open ? MODE_SWITCH_TIP_STEPS[0] : null,
        index: 0,
        total: 1,
        isFirst: true,
        isLast: true,
        start: vi.fn(),
        next: close,
        back: vi.fn(),
        close,
    };
}

function renderTip(state: FeedModeSwitchTipState) {
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <FeedModeSwitchTip tip={state} />
        </NextIntlClientProvider>,
    );
}

describe('FeedModeSwitchTip', () => {
    it('shows nothing when closed', () => {
        renderTip(tip(false));
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('says what the switch does, with Done only', () => {
        const close = vi.fn();
        renderTip(tip(true, close));
        const card = screen.getByRole('dialog', { name: en.FeedLayout.modeSwitchTip.title });
        expect(card).toHaveAccessibleDescription(en.FeedLayout.modeSwitchTip.body);
        within(card).getByRole('button', { name: en.InvitationEditor.tour.done }).click();
        expect(close).toHaveBeenCalledOnce();
    });

    it('has the approved wording in both languages', () => {
        expect(en.FeedLayout.modeSwitchTip).toEqual({
            title: 'Invitation and Social Feed',
            body: "Switch between the invitation and the guests' photos and posts.",
        });
        expect(el.FeedLayout.modeSwitchTip).toEqual({
            title: 'Πρόσκληση και Social Feed',
            body: 'Αλλάξτε ανάμεσα στην πρόσκληση και στις φωτογραφίες και αναρτήσεις των καλεσμένων.',
        });
    });
});
