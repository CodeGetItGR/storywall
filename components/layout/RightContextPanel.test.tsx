import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { RightContextPanel } from '@/components/layout/RightContextPanel';
import { type FeedBar, publishFeedBar } from '@/lib/feedBar';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
const panel = vi.hoisted(() => ({ visible: true }));
vi.mock('@/hooks/useRightContextPanel', () => ({
    useRightContextPanel: () => ({ visible: panel.visible, activeEvent: { id: 'evt' }, isHost: false, actionItems: [] }),
}));

afterEach(() => {
    cleanup();
    publishFeedBar(null);
    panel.visible = true;
});

describe('RightContextPanel', () => {
    it("draws a white curtain with ink text only on the feed's theme", () => {
        render(<RightContextPanel />);
        const classes = screen.getByRole('complementary').className.split(' ');
        expect(classes).toContain('bg-event');
        expect(classes).toContain('[.feed-backdrop_&]:bg-white/50');
        expect(classes).toContain('[.feed-backdrop_&]:[--ink-muted:var(--ink)]');
        expect(classes).toContain('[.feed-backdrop_&]:[--ink-faint:var(--ink)]');
        // Nothing of the curtain outside a theme.
        expect(classes.filter((name) => /^(bg-white|\[--ink)/.test(name))).toEqual([]);
    });

    // Owner, 2026-12-29: on a computer the switch sits at the sidebar's top.
    it('draws the switch the feed publishes, also for a guest with no tools', () => {
        const onSelect = vi.fn();
        panel.visible = false;
        publishFeedBar({ eventId: 'evt', modeSwitch: { mode: 'invitation', onSelect } } as unknown as FeedBar);
        render(<RightContextPanel />);
        expect(screen.getByRole('button', { name: 'invitation' }).getAttribute('aria-pressed')).toBe('true');
        fireEvent.click(screen.getByRole('button', { name: 'socialFeed' }));
        expect(onSelect).toHaveBeenCalledWith('feed');
    });

    it('has no switch while the page publishes none, and no panel with nothing in it', () => {
        render(<RightContextPanel />);
        expect(screen.queryByRole('button', { name: 'invitation' })).toBeNull();
        cleanup();
        panel.visible = false;
        render(<RightContextPanel />);
        expect(screen.queryByRole('complementary')).toBeNull();
    });
});
