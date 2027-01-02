import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Header } from '@/components/feed/Header';

vi.mock('@/hooks/useFeedBackdropStrip', () => ({ useFeedBackdropStrip: () => ({ current: null }) }));
vi.mock('@/components/common/Logo', () => ({
    Logo: ({ wordmarkClassName }: { wordmarkClassName?: string }) => (
        <span data-testid="logo" data-wordmark={wordmarkClassName}>
            Logo
        </span>
    ),
}));

const wordmarkClasses = () => screen.getByTestId('logo').getAttribute('data-wordmark')!.split(' ');

afterEach(cleanup);

describe('Header', () => {
    it('draws the page colour on its fill, which also holds its line', () => {
        const { container } = render(<Header />);
        const header = container.firstElementChild!;
        const fill = container.querySelector('.feed-backdrop-strip-fill')!;
        expect(header.className).not.toMatch(/\bbg-/);
        expect(fill.getAttribute('aria-hidden')).toBe('true');
        expect(fill.classList.contains('bg-event')).toBe(true);
    });

    it('draws the logo on the left and the switch on the right', () => {
        const { container } = render(<Header modeSwitch={<span>switch</span>} />);
        const row = container.querySelector('.justify-between')!;
        expect(row.firstElementChild).toHaveTextContent('Logo');
        expect(row.lastElementChild).toHaveTextContent('switch');
    });

    it('draws the countdown on the right on an event without an invitation', () => {
        const { container } = render(<Header countdown={<span>countdown</span>} />);
        expect(container.querySelector('.justify-between')!.lastElementChild).toHaveTextContent('countdown');
    });

    it('is the logo alone without a switch and a countdown', () => {
        const { container } = render(<Header />);
        expect(container.querySelector('.justify-between')!.children).toHaveLength(1);
    });

    it('keeps the full logo beside the switch at every width', () => {
        render(<Header modeSwitch={<span>switch</span>} />);
        expect(wordmarkClasses().some((name) => /hidden/.test(name))).toBe(false);
    });

    it('keeps the full logo without the switch', () => {
        render(<Header />);
        expect(wordmarkClasses().some((name) => /hidden/.test(name))).toBe(false);
    });
});
