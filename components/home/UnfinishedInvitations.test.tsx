import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { storyUser } from '@/.storybook/fixtures';
import HomePage from '@/app/(main)/(app)/home/PageClient';
import { settle } from '@/components/feed/edit/feedEditTopTestKit';
import { fakeTrialServer, visit } from '@/components/feed/visitor/visitorTestKit';
import en from '@/messages/en.json';

vi.mock('next/navigation', async () => (await import('@/components/feed/visitor/navigationMock.testUtils')).navigationMock);
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

const { unfinished, delete: confirm } = en.InvitationTrial;
const { delete: deleteLabel, cancel } = en.InvitationEditor;
const EXPIRES = '2027-01-30T10:00:00Z';
let server: ReturnType<typeof fakeTrialServer>;

const invitation = (id: string, title: string | null) =>
    Object.assign(server.seed({ id, expiresAt: EXPIRES }, storyUser.userId), { title, themeName: 'Olive', startAt: null, updatedAt: EXPIRES });
const home = async (showsUnfinished = true) => {
    server.state.user = storyUser.userId;
    await visit({ address: '/home', user: storyUser, children: <HomePage showsUnfinished={showsUnfinished} /> });
    await settle(100);
};
const list = () => screen.findByRole('region', { name: unfinished.heading });
const lists = () => server.sent('GET', /^\/api\/invitation-trials$/);

beforeEach(() => {
    server = fakeTrialServer();
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    window.localStorage.clear();
});

describe('unfinished invitations on Home', () => {
    it('lists each above the empty state, with when it goes and the way back to it', async () => {
        invitation('t-1', 'Anna & Nikos');
        invitation('t-2', null);
        await home();
        const section = await list();
        const rows = within(section).getAllByRole('listitem');
        expect(rows).toHaveLength(2);
        expect(rows[0]).toHaveTextContent('Anna & Nikos');
        expect(rows[0]).toHaveTextContent('It will be deleted on January 30, 2027 if nothing changes.');
        expect(within(rows[0]).getByRole('link')).toHaveAttribute('href', '/try/t-1');
        // One with no names yet goes by its design.
        expect(rows[1]).toHaveTextContent('Olive');
        const empty = screen.getByText(en.WelcomePage.title);
        expect(section.compareDocumentPosition(empty) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('shows nothing without one', async () => {
        await home();
        await waitFor(() => expect(lists()).toHaveLength(1));
        expect(screen.queryByText(unfinished.heading)).toBeNull();
    });

    it('asks for nothing while designing without an account is not released', async () => {
        invitation('t-1', 'Anna & Nikos');
        await home(false);
        expect(lists()).toEqual([]);
        expect(screen.queryByText(unfinished.heading)).toBeNull();
    });

    it('deletes one only after asking, and keeps it when that fails', async () => {
        invitation('t-1', 'Anna & Nikos');
        window.localStorage.setItem('storywall.createEventWizard.t-1', '{}');
        await home();
        const ask = async () => {
            fireEvent.click(within(await list()).getByRole('button', { name: new RegExp(deleteLabel) }));
            const dialog = await screen.findByRole('dialog');
            expect(dialog).toHaveTextContent(confirm.title);
            expect(dialog).toHaveTextContent(confirm.body);
            return within(dialog);
        };
        fireEvent.click((await ask()).getAllByRole('button', { name: cancel }).at(-1)!);
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(server.sent('DELETE', /./)).toEqual([]);

        server.refuse('DELETE /api/invitation-trials/t-1', { status: 400 });
        const dialog = await ask();
        fireEvent.click(dialog.getByRole('button', { name: deleteLabel }));
        expect(await dialog.findByRole('alert')).toBeInTheDocument();
        expect(server.trials.has('t-1')).toBe(true);

        fireEvent.click(dialog.getByRole('button', { name: deleteLabel }));
        await waitFor(() => expect(screen.queryByText(unfinished.heading)).toBeNull());
        expect(server.trials.has('t-1')).toBe(false);
        expect(window.localStorage.getItem('storywall.createEventWizard.t-1')).toBeNull();
    });
});
