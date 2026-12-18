import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { RsvpPrompt } from '@/components/feed/RsvpPrompt';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en' }));

afterEach(() => {
    cleanup();
    push.mockReset();
});

describe('RsvpPrompt', () => {
    it("opens the member's RSVP page", () => {
        render(<RsvpPrompt eventId="e1" deadline={null} />);
        fireEvent.click(screen.getAllByRole('button')[0]);
        expect(push).toHaveBeenCalledWith('/events/e1/tools/rsvp/submit?attending=attending');
    });

    // KAN-246: the signed-out page opens its own form.
    it('hands the answer to onAnswer in its place', () => {
        const onAnswer = vi.fn();
        render(<RsvpPrompt eventId="e1" deadline={null} onAnswer={onAnswer} />);
        fireEvent.click(screen.getAllByRole('button')[1]);
        expect(onAnswer).toHaveBeenCalledWith(false);
        expect(push).not.toHaveBeenCalled();
    });
});
