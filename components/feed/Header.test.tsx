import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Header } from '@/components/feed/Header';

vi.mock('@/hooks/useFeedBackdropStrip', () => ({ useFeedBackdropStrip: () => ({ current: null }) }));
vi.mock('@/components/common/Logo', () => ({ Logo: () => <span>Logo</span> }));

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

    it("draws the logo on the left and the switch on the right, in the countdown's old place", () => {
        const { container } = render(<Header modeSwitch={<span>switch</span>} />);
        const row = container.querySelector('.justify-between')!;
        expect(row.firstElementChild).toHaveTextContent('Logo');
        expect(row.lastElementChild).toHaveTextContent('switch');
    });

    it('is the logo alone without a switch', () => {
        const { container } = render(<Header />);
        expect(container.querySelector('.justify-between')!.children).toHaveLength(1);
        expect(screen.queryByText('Countdown')).toBeNull();
    });
});
