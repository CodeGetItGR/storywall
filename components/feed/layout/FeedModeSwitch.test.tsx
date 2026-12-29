import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

afterEach(cleanup);

function renderSwitch(mode: 'invitation' | 'feed', onSelect = vi.fn()) {
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <FeedModeSwitch mode={mode} onSelect={onSelect} />
        </NextIntlClientProvider>,
    );
    return onSelect;
}

describe('FeedModeSwitch', () => {
    it('shows both halves, the chosen one pressed, with the thumb under it', () => {
        renderSwitch('feed');
        expect(screen.getByRole('button', { name: en.FeedLayout.invitation }).getAttribute('aria-pressed')).toBe('false');
        expect(screen.getByRole('button', { name: en.FeedLayout.socialFeed }).getAttribute('aria-pressed')).toBe('true');
        expect(document.querySelector('[data-feed-mode-thumb]')?.className).toContain('translate-x-full');
    });

    // In the right sidebar of a dark theme the page's light text colour made the other half vanish on the white pill.
    it("keeps the app's own text colours on a themed page", () => {
        renderSwitch('invitation');
        expect(document.querySelector('[data-feed-mode-switch]')).toHaveClass('[--ink:var(--color-ink)]', '[--ink-muted:var(--color-ink-muted)]');
    });

    it('picks a mode', async () => {
        const onSelect = renderSwitch('invitation');
        await userEvent.click(screen.getByRole('button', { name: en.FeedLayout.socialFeed }));
        expect(onSelect).toHaveBeenCalledExactlyOnceWith('feed');
    });

    it('has the two halves only, with no Edit button', () => {
        renderSwitch('invitation');
        expect(screen.getAllByRole('button')).toHaveLength(2);
        expect(screen.queryByRole('button', { name: en.FeedEditor.edit })).toBeNull();
        expect(document.querySelector('[data-feed-mode-thumb]')).not.toBeNull();
    });

    it('is 36 px tall, each half 30 px to look at and 40 px to tap', () => {
        renderSwitch('invitation');
        const half = screen.getByRole('button', { name: en.FeedLayout.invitation });
        expect(half.parentElement).toHaveClass('h-9', 'p-[3px]');
        expect(half).toHaveClass('h-[30px]', 'whitespace-nowrap', 'before:-inset-y-[5px]');
    });

    it('shows the icons alone on phones, 40 px wide each, with the words as names and hover text', () => {
        renderSwitch('invitation');
        for (const label of [en.FeedLayout.invitation, en.FeedLayout.socialFeed]) {
            const half = screen.getByRole('button', { name: label });
            expect(half).toHaveAttribute('title', label);
            expect(half).toHaveClass('max-sm:w-10', 'max-sm:px-0');
            expect(screen.getByText(label, { selector: 'span' })).toHaveClass('max-sm:hidden');
        }
    });

    it('is what the tip lights up', () => {
        renderSwitch('invitation');
        expect(document.querySelectorAll('[data-feed-mode-switch]')).toHaveLength(1);
    });

    it('names the second half Social Feed, in both languages', () => {
        expect(en.FeedLayout.socialFeed).toBe('Social Feed');
        expect(el.FeedLayout.socialFeed).toBe('Social Feed');
        expect('posts' in en.FeedLayout).toBe(false);
        expect(en.FeedEditor.themes).toBe('Themes');
        expect(el.FeedEditor.themes).toBe('Θέματα');
    });
});
