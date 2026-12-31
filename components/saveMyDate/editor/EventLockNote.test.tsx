import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EventLockNote } from '@/components/saveMyDate/editor/EventLockNote';
import en from '@/messages/en.json';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/' }));

const { schedule, note, visitorNote, change } = en.InvitationEditor.eventLock;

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

    it("keeps the host's words beside a page", () => {
        renderNote('/events/e1/tools/schedule');
        expect(screen.getByText(note)).toBeInTheDocument();
        expect(screen.queryByText(visitorNote)).toBeNull();
    });

    // Someone trying a design has no event: the value is from the details they gave.
    it("opens it in place in a visitor's words", () => {
        const open = vi.fn();
        renderNote(open);
        expect(screen.getByText(visitorNote)).toBeInTheDocument();
        expect(screen.queryByText(note)).toBeNull();
        expect(screen.queryByRole('link')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: change }));
        expect(open).toHaveBeenCalledOnce();
    });

    it('is the note alone with neither', () => {
        renderNote(undefined);
        expect(screen.getByText(note)).toBeInTheDocument();
        expect(screen.queryByRole('button')).toBeNull();
        expect(screen.queryByRole('link')).toBeNull();
    });
});
