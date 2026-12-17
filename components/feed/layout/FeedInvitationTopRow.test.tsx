import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { FeedInvitationTopRow } from './FeedInvitationTopRow';

describe('FeedInvitationTopRow', () => {
    afterEach(cleanup);

    it('puts the pencil left (desktop only) and the switch right', () => {
        render(<FeedInvitationTopRow pencil={<button type="button">pencil</button>} modeSwitch={<div>switch</div>} />);
        const pencil = screen.getByText('pencil').parentElement;
        expect(pencil).toHaveClass('hidden', 'md:flex');
        expect(screen.getByText('switch').parentElement).toHaveClass('ml-auto');
    });

    it('draws only the switch without a pencil', () => {
        render(<FeedInvitationTopRow pencil={null} modeSwitch={<div>switch</div>} />);
        expect(screen.queryByText('pencil')).toBeNull();
        expect(screen.getByText('switch')).toBeTruthy();
    });

    it('draws only the desktop pencil without a switch', () => {
        render(<FeedInvitationTopRow pencil={<button type="button">pencil</button>} modeSwitch={null} />);
        expect(screen.getByText('pencil').parentElement).toHaveClass('hidden', 'md:flex');
    });

    it('draws nothing with neither', () => {
        const { container } = render(<FeedInvitationTopRow pencil={null} modeSwitch={null} />);
        expect(container.firstChild).toBeNull();
    });
});
