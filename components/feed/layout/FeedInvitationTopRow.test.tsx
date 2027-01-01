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

    it('lies over the cover, taking no room, and lets taps between its controls through', () => {
        const { container } = render(<FeedInvitationTopRow pencil={<button type="button">pencil</button>} modeSwitch={<div>switch</div>} />);
        expect(container.firstChild).toHaveClass('absolute', 'pointer-events-none', '*:pointer-events-auto');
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

    it('hides the whole row below md when it holds only the pencil', () => {
        const { container } = render(<FeedInvitationTopRow pencil={<button type="button">pencil</button>} modeSwitch={null} />);
        expect(container.firstChild).toHaveClass('hidden', 'md:flex');
    });

    it('keeps the row visible on phones when the switch is there', () => {
        const { container } = render(<FeedInvitationTopRow pencil={<button type="button">pencil</button>} modeSwitch={<div>switch</div>} />);
        expect(container.firstChild).toHaveClass('flex');
        expect(container.firstChild).not.toHaveClass('hidden');
    });

    it('puts the install offer between the pencil and the switch, on phones too', () => {
        const { container, rerender } = render(
            <FeedInvitationTopRow pencil={<i>pencil</i>} modeSwitch={<div>switch</div>} install={<p>install</p>} />,
        );
        expect(container.textContent).toBe('pencilinstallswitch');
        rerender(<FeedInvitationTopRow pencil={<i>pencil</i>} modeSwitch={null} install={<p>install</p>} />);
        expect(container.firstChild).not.toHaveClass('hidden');
    });

    it('draws nothing with neither', () => {
        const { container } = render(<FeedInvitationTopRow pencil={null} modeSwitch={null} />);
        expect(container.firstChild).toBeNull();
    });
});
