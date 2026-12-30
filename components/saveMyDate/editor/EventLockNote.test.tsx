import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EventLockNote } from '@/components/saveMyDate/editor/EventLockNote';
import en from '@/messages/en.json';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/' }));

const { schedule, note } = en.InvitationEditor.eventLock;

function renderNote(href: string | (() => void) | undefined) {
    render(
        <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
            <EventLockNote source="schedule" href={href} />
        </NextIntlClientProvider>,
    );
}

describe('EventLockNote', () => {
    afterEach(cleanup);

    it("links to the event's page", () => {
        renderNote('/events/e1/tools/schedule');
        expect(screen.getByRole('link', { name: schedule })).toHaveAttribute('href', '/events/e1/tools/schedule');
    });

    it('opens it in place when there is no page to go to', () => {
        const open = vi.fn();
        renderNote(open);
        expect(screen.queryByRole('link')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: schedule }));
        expect(open).toHaveBeenCalledOnce();
    });

    it('is the note alone with neither', () => {
        renderNote(undefined);
        expect(screen.getByText(note)).toBeInTheDocument();
        expect(screen.queryByRole('button')).toBeNull();
        expect(screen.queryByRole('link')).toBeNull();
    });
});
