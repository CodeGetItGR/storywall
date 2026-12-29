import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/client';

import InviteOnboardingBoundary from './InviteOnboardingBoundary';

const mocks = vi.hoisted(() => ({
    replace: vi.fn(),
    accept: vi.fn(),
    search: new URLSearchParams(),
    myEvents: { data: [] as { eventId: string }[] | undefined, isLoading: false },
    preview: {
        inviteToken: 'tok',
        eventId: 'event-1',
        eventTitle: 'Party',
        expired: false,
        alreadyUsed: false,
        eventFull: undefined as boolean | undefined,
        gift: null,
        vendorType: null as string | null,
    },
}));

vi.mock('next-intl', () => ({
    useTranslations: (ns?: string) => (key: string) => (ns === 'Vendors.invite' ? `vendor:${key}` : key),
    useLocale: () => 'en',
}));
vi.mock('next/navigation', () => ({
    useRouter: () => ({ replace: mocks.replace }),
    useSearchParams: () => mocks.search,
    usePathname: () => '/invite/tok',
}));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true, isBootstrapping: false }) }));
vi.mock('@/hooks/useApiErrorMessage', () => ({ useApiErrorMessage: () => () => 'error copy' }));
vi.mock('@/hooks/useMyEvents', () => ({ useMyEvents: () => mocks.myEvents }));
vi.mock('@/hooks/useEventInvitations', () => ({
    useEventInvitationPreview: () => ({
        data: mocks.preview,
        isLoading: false,
        error: null,
    }),
    useAcceptEventInvitation: () => ({ mutateAsync: mocks.accept, isPending: false }),
}));
vi.mock('@/components/invite/InviteLayout', () => ({
    InviteLayout: ({ children, actions }: { children: ReactNode; actions?: ReactNode }) => (
        <div>
            {children}
            {actions}
        </div>
    ),
}));
vi.mock('@/components/invite/InviteOnboardingState', () => ({
    InviteOnboardingState: ({ isLoading, terminalState, content }: { isLoading: boolean; terminalState: ReactNode; content: ReactNode }) =>
        isLoading ? <div>loading</div> : <div>{terminalState ?? content}</div>,
}));

describe('InviteOnboardingBoundary accepting as a signed-in user', () => {
    beforeEach(() => {
        mocks.replace.mockReset();
        mocks.accept.mockReset();
        mocks.myEvents = { data: [], isLoading: false };
        mocks.preview.vendorType = null;
        mocks.preview.alreadyUsed = false;
        mocks.search = new URLSearchParams();
    });
    afterEach(cleanup);

    // KAN-246: a module block's Open on the signed-out feed lands on its tool after joining.
    it('opens next once accepted when it is a page of this event', async () => {
        mocks.search = new URLSearchParams({ next: '/events/event-1/tools/gallery' });
        mocks.accept.mockResolvedValue({ eventId: 'event-1' });
        render(<InviteOnboardingBoundary token="tok" />);

        fireEvent.click(screen.getByRole('button', { name: /join/ }));

        await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/events/event-1/tools/gallery'));
    });

    it('ignores next for another event', async () => {
        mocks.search = new URLSearchParams({ next: '/events/event-2/tools/gallery' });
        mocks.accept.mockResolvedValue({ eventId: 'event-1' });
        render(<InviteOnboardingBoundary token="tok" />);

        fireEvent.click(screen.getByRole('button', { name: /join/ }));

        await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/events/event-1/feed'));
    });

    it('sends an existing member to next', async () => {
        mocks.search = new URLSearchParams({ next: '/events/event-1/tools/wishbook' });
        mocks.myEvents = { data: [{ eventId: 'event-1' }], isLoading: false };
        render(<InviteOnboardingBoundary token="tok" />);

        await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/events/event-1/tools/wishbook'));
    });

    it('opens the event once accepted', async () => {
        mocks.accept.mockResolvedValue({ eventId: 'event-1' });
        render(<InviteOnboardingBoundary token="tok" />);

        fireEvent.click(screen.getByRole('button', { name: /join/ }));

        await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/events/event-1/feed'));
    });

    // A member reopening the shared join link: they're already in, so this is not an error.
    it.each([5003, 5001])('opens the event when the caller is already a member (409/%i)', async (errorCode) => {
        mocks.accept.mockRejectedValue(new ApiError(409, { status: 409, errorCode }));
        render(<InviteOnboardingBoundary token="tok" />);

        fireEvent.click(screen.getByRole('button', { name: /join/ }));

        await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/events/event-1/feed'));
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('shows the reason when the link is full (409/5035)', async () => {
        mocks.accept.mockRejectedValue(new ApiError(409, { status: 409, errorCode: 5035 }));
        render(<InviteOnboardingBoundary token="tok" />);

        fireEvent.click(screen.getByRole('button', { name: /join/ }));

        expect(await screen.findByRole('alert')).toHaveTextContent('error copy');
        expect(mocks.replace).not.toHaveBeenCalled();
    });

    it('opens the feed straight away for an existing member', async () => {
        mocks.myEvents = { data: [{ eventId: 'event-1' }], isLoading: false };
        render(<InviteOnboardingBoundary token="tok" />);

        await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/events/event-1/feed'));
        expect(screen.queryByRole('button', { name: /join/ })).not.toBeInTheDocument();
    });

    it('holds the join button until memberships are known', () => {
        mocks.myEvents = { data: undefined, isLoading: true };
        render(<InviteOnboardingBoundary token="tok" />);

        expect(screen.queryByRole('button', { name: /join/ })).not.toBeInTheDocument();
        expect(mocks.replace).not.toHaveBeenCalled();
    });
});

describe('InviteOnboardingBoundary on an invitation with no places left', () => {
    beforeEach(() => {
        mocks.myEvents = { data: [], isLoading: false };
        mocks.preview.vendorType = null;
        mocks.preview.alreadyUsed = true;
    });
    afterEach(() => {
        cleanup();
        mocks.preview.alreadyUsed = false;
        mocks.preview.eventFull = undefined;
    });

    it("says the event is full on the event's own link, and still offers to sign in", () => {
        mocks.preview.eventFull = true;
        render(<InviteOnboardingBoundary token="tok" />);
        expect(screen.getByRole('heading', { name: 'fullEvent.title' })).toBeInTheDocument();
        expect(screen.getByText('fullEvent.description')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'haveAccount' })).toBeInTheDocument();
    });

    // undefined: a backend from before the field.
    it.each([false, undefined])('says a personal invitation has been used (eventFull %s)', (eventFull) => {
        mocks.preview.eventFull = eventFull;
        render(<InviteOnboardingBoundary token="tok" />);
        expect(screen.getByRole('heading', { name: 'alreadyUsedInvite.title' })).toBeInTheDocument();
        expect(screen.getByText('alreadyUsedInvite.description')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'haveAccount' })).toBeInTheDocument();
    });
});

describe('InviteOnboardingBoundary on a vendor link', () => {
    beforeEach(() => {
        mocks.replace.mockReset();
        mocks.accept.mockReset();
        mocks.myEvents = { data: [], isLoading: false };
        mocks.preview.vendorType = 'PHOTOGRAPHER';
        mocks.preview.alreadyUsed = false;
    });
    afterEach(cleanup);

    it('says which vendor the link is for', () => {
        render(<InviteOnboardingBoundary token="tok" />);
        expect(screen.getByText('vendor:PHOTOGRAPHER')).toBeInTheDocument();
    });

    it('lets an existing guest join as the vendor instead of sending them to the feed', async () => {
        mocks.myEvents = { data: [{ eventId: 'event-1' }], isLoading: false };
        mocks.accept.mockResolvedValue({ eventId: 'event-1' });
        render(<InviteOnboardingBoundary token="tok" />);
        expect(mocks.replace).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: /join/ }));
        await waitFor(() => expect(mocks.accept).toHaveBeenCalledWith('tok'));
        expect(mocks.replace).toHaveBeenCalledWith('/events/event-1/feed');
    });

    // alreadyUsed means the event is full; a vendor reopening their own link still gets in.
    it('still offers Join when the event holds all its vendors', () => {
        mocks.preview.alreadyUsed = true;
        render(<InviteOnboardingBoundary token="tok" />);
        expect(screen.getByRole('button', { name: /join/ })).toBeInTheDocument();
    });

    it('shows the reason when a new vendor does not fit (409/5177)', async () => {
        mocks.preview.alreadyUsed = true;
        mocks.accept.mockRejectedValue(new ApiError(409, { status: 409, errorCode: 5177 }));
        render(<InviteOnboardingBoundary token="tok" />);
        fireEvent.click(screen.getByRole('button', { name: /join/ }));
        expect(await screen.findByRole('alert')).toHaveTextContent('error copy');
        expect(mocks.replace).not.toHaveBeenCalled();
    });

    it('shows the reason when a host opens the link (409/5178)', async () => {
        mocks.myEvents = { data: [{ eventId: 'event-1' }], isLoading: false };
        mocks.accept.mockRejectedValue(new ApiError(409, { status: 409, errorCode: 5178 }));
        render(<InviteOnboardingBoundary token="tok" />);
        fireEvent.click(screen.getByRole('button', { name: /join/ }));
        expect(await screen.findByRole('alert')).toHaveTextContent('error copy');
        expect(mocks.replace).not.toHaveBeenCalled();
    });
});
