import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { FeedInvitationTopRow } from './FeedInvitationTopRow';

describe('FeedInvitationTopRow', () => {
    afterEach(cleanup);

    it('lies over the cover with the switch on the right, taking no room, and lets taps beside it through', () => {
        const { container } = render(<FeedInvitationTopRow modeSwitch={<div>switch</div>} />);
        expect(screen.getByText('switch')).toBeTruthy();
        expect(container.firstChild).toHaveClass('absolute', 'justify-end', 'pointer-events-none', '*:pointer-events-auto');
    });

    // On a theme whose top is the plain cover photo it stood on the photo's edge (owner, 2026-12-29).
    it("sits in the plain photo's corner, and at the band's edge only on a theme's own top", () => {
        const { container } = render(<FeedInvitationTopRow modeSwitch={<div>switch</div>} />);
        expect(container.firstChild).toHaveClass('top-0', 'px-5', 'pt-6');
        expect(container.firstChild).toHaveClass('[.feed-themed_:not(:has([data-feed-banner]))>&]:top-[calc(var(--feed-band-space,0px)*-1)]');
    });

    it('draws nothing without a switch', () => {
        const { container } = render(<FeedInvitationTopRow modeSwitch={null} />);
        expect(container.firstChild).toBeNull();
    });
});
