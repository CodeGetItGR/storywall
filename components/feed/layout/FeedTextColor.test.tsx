import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedTextColor } from '@/components/feed/layout/FeedTextColor';
import type { InvitationSection } from '@/lib/invitation/sections';

const colors = vi.hoisted(() => ({ on: false }));
vi.mock('@/lib/feedColorControls', () => ({
    get FEED_SECTION_COLORS() {
        return colors.on;
    },
}));

const cover = { type: 'feedCover', data: { textColor: '#7A3B2E' } } as unknown as Pick<InvitationSection, 'type' | 'data'>;

afterEach(() => {
    cleanup();
    colors.on = false;
});

describe('FeedTextColor', () => {
    it('ignores a saved colour while the colour controls are off: the text follows the page (KAN-329)', () => {
        render(
            <FeedTextColor section={cover}>
                <p>Eleni & Nikos</p>
            </FeedTextColor>,
        );
        expect(screen.getByText('Eleni & Nikos').parentElement?.style.color ?? '').toBe('');
    });

    it("draws the block's text in the saved colour once they're back", () => {
        colors.on = true;
        render(
            <FeedTextColor section={cover}>
                <p>Eleni & Nikos</p>
            </FeedTextColor>,
        );
        expect(screen.getByText('Eleni & Nikos').parentElement).toHaveStyle({ color: '#7A3B2E' });
    });
});
