import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedTop } from '@/components/feed/layout/FeedTop';
import type { FeedTopProps } from '@/components/feed/layout/FeedTopFrame';
import { drawsLook } from '@/lib/feedLayout';

vi.mock('@/components/feed/layout/FeedDesignTop', () => ({ FeedDesignTop: () => <p>design</p> }));
vi.mock('@/components/feed/layout/FeedLookTop', () => ({ FeedLookTop: () => <p>look</p> }));
afterEach(cleanup);

describe('drawsLook', () => {
    it('gives the default look to the Invitation alone', () => {
        const view = { look: false, defaultLook: {} };
        expect(drawsLook(view, 'invitation')).toBe(true);
        expect(drawsLook(view, 'feed')).toBe(false);
        expect(drawsLook(view, 'single')).toBe(false);
    });

    it('keeps the look a saved layout needs in every mode', () => {
        expect(drawsLook({ look: true, defaultLook: null }, 'feed')).toBe(true);
        expect(drawsLook({ look: false, defaultLook: null }, 'invitation')).toBe(false);
    });
});

// A design made of files is the invitation's alone (KAN-363): Social Feed keeps the app's own look, in its colours.
describe('FeedTop with a design made of files', () => {
    const draw = (design: object | null, mode: FeedTopProps['mode']) =>
        render(<FeedTop view={{ look: true, defaultLook: null, design } as never} mode={mode} cover={null} stories={null} rsvp={null} />);

    it('draws the design in the invitation and nowhere else', async () => {
        draw({ slug: 'circus' }, 'invitation');
        expect(await screen.findByText('design')).toBeInTheDocument();
        cleanup();
        for (const mode of ['feed', 'single'] as const) {
            draw({ slug: 'circus' }, mode);
            expect(await screen.findByText('look')).toBeInTheDocument();
            cleanup();
        }
        draw(null, 'invitation');
        expect(await screen.findByText('look')).toBeInTheDocument();
        expect(screen.queryByText('design')).toBeNull();
    });
});
