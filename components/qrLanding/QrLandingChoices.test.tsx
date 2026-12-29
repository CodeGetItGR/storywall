import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { QrLandingChoices } from '@/components/qrLanding/QrLandingChoices';
import { invitationPublicUrl } from '@/lib/invitation/publication';
import type { QrEventDetails, QrLandingPlan } from '@/lib/qrLanding';
import { routes } from '@/lib/routes';
import { SITE_URL } from '@/lib/seo';

const trackFlow = vi.hoisted(() => vi.fn());

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/flowTracking', () => ({ trackFlow }));

const GUEST_PLAN: QrLandingPlan = { choices: ['join', 'upload', 'wish'], joinInviteToken: 'inv', uploadToken: 'up', wishToken: 'wish', invitationSlug: null };

function renderChoices(plan: QrLandingPlan, isSignedIn = false, eventId: string | null = 'e1', details: QrEventDetails | null = null) {
    return render(<QrLandingChoices eventId={eventId} onChoose={vi.fn()} plan={plan} isSignedIn={isSignedIn} details={details} />);
}

// Joining is the last row of the list, with the account buttons inside it for a guest without an account.
describe('QrLandingChoices', () => {
    afterEach(cleanup);

    it('shows a guest every choice as a row with its line, and the account note under joining', () => {
        renderChoices(GUEST_PLAN);

        expect(screen.getAllByRole('img').map((icon) => icon.getAttribute('alt'))).toEqual(['guestCode.uploadButton', 'guestCode.wishButton', 'choices.join']);
        expect(screen.getByText('guestCode.uploadButton').parentElement).toHaveTextContent('choices.uploadLine');
        expect(screen.getByText('guestCode.wishButton').parentElement).toHaveTextContent('choices.wishLine');
        expect(screen.getByText('choices.join').parentElement).toHaveTextContent('choices.joinLine');
        expect(screen.getByText('choices.freeAccount')).toBeInTheDocument();
    });

    // The row's own buttons are the way in, so the row itself is not a link around them.
    it('does not link the join row itself for a guest without an account', () => {
        renderChoices(GUEST_PLAN);

        expect(screen.queryByRole('link', { name: /choices\.join/ })).toBeNull();
    });

    // The landing icons are white, made for a colored page, so one of them would not show here.
    it('draws the invitation with a colored icon like the other choices', () => {
        renderChoices({ ...GUEST_PLAN, choices: ['join', 'invitation', 'wish'], invitationSlug: 'maria-nikos' });

        expect(screen.getByRole('img', { name: 'choices.invitation' })).toHaveAttribute('src', '/icons/sections/invitation.svg');
    });

    it('keeps joining last when the event has an invitation', () => {
        renderChoices({ ...GUEST_PLAN, choices: ['join', 'invitation', 'upload', 'wish'], invitationSlug: 'maria-nikos' });

        const names = screen.getAllByRole('img').map((icon) => icon.getAttribute('alt'));
        expect(names).toEqual(['choices.invitation', 'guestCode.uploadButton', 'guestCode.wishButton', 'choices.join']);
    });

    // The invite page between this page and the forms is skipped: both carry the invite and lead to the feed.
    it('sends a guest straight to sign-up and log-in with the event invite', () => {
        renderChoices(GUEST_PLAN);

        const register = screen.getByRole('link', { name: 'createAccount' }).getAttribute('href') ?? '';
        const login = screen.getByRole('link', { name: 'haveAccount' }).getAttribute('href') ?? '';
        expect(register).toMatch(/^\/register\?/);
        expect(login).toMatch(/^\/login\?/);
        for (const href of [register, login]) {
            const query = new URLSearchParams(href.split('?')[1]);
            expect(query.get('invite')).toBe('inv');
            expect(query.get('next')).toContain('e1');
        }
    });

    it('counts the sign-up and log-in taps like the invite page', () => {
        renderChoices(GUEST_PLAN);

        fireEvent.click(screen.getByRole('link', { name: 'createAccount' }));
        fireEvent.click(screen.getByRole('link', { name: 'haveAccount' }));
        expect(trackFlow).toHaveBeenNthCalledWith(1, { name: 'Invite Choice', choice: 'register' });
        expect(trackFlow).toHaveBeenNthCalledWith(2, { name: 'Invite Choice', choice: 'login' });
    });

    it('shows when and where above the choices', () => {
        renderChoices(GUEST_PLAN, false, 'e1', { when: 'Sat, Nov 28, 2026, 6:30 PM', where: 'Kifisia' });

        expect(screen.getByText('Sat, Nov 28, 2026, 6:30 PM')).toBeInTheDocument();
        expect(screen.getByText('Kifisia')).toBeInTheDocument();
    });

    it('gives someone signed in a plain last row that joins', () => {
        renderChoices(GUEST_PLAN, true);

        const links = screen.getAllByRole('link');
        expect(links).toHaveLength(1);
        expect(links[0]).toHaveAttribute('href', expect.stringContaining('inv'));
        expect(links[0]).toHaveTextContent('choices.joinLine');
        expect(screen.queryByText('choices.freeAccount')).toBeNull();
    });

    it('gives a member Open the event as the last row', () => {
        renderChoices({ choices: ['open', 'upload', 'wishbook'], joinInviteToken: 'inv', uploadToken: 'up', wishToken: null, invitationSlug: null }, true);

        const link = screen.getByRole('link', { name: /choices\.open/ });
        expect(link).toHaveAttribute('href', routes.events.feed('e1'));
        expect(link).toHaveTextContent('choices.eventHint');
        expect(screen.getAllByRole('img').at(-1)).toHaveAttribute('alt', 'choices.open');
        expect(screen.queryByText('choices.freeAccount')).toBeNull();
    });

    it('shows a lite guest code its two rows only', () => {
        renderChoices({ choices: ['upload', 'wish'], joinInviteToken: null, uploadToken: 'self', wishToken: 'self', invitationSlug: null }, false, null);

        expect(screen.getAllByRole('img')).toHaveLength(2);
        expect(screen.queryByRole('link')).toBeNull();
        expect(screen.getByText('choices.uploadLine')).toBeInTheDocument();
    });

    // Nobody can join a demo event: its own buttons take the place of the account ones.
    it('puts the given buttons in the join row', () => {
        render(
            <QrLandingChoices
                eventId="e1"
                onChoose={vi.fn()}
                plan={GUEST_PLAN}
                isSignedIn={false}
                details={null}
                joinActions={<button type="button">plans</button>}
            />,
        );

        expect(screen.getByText('choices.join')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'plans' })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /createAccount|haveAccount/ })).toBeNull();
        expect(screen.queryByText('choices.freeAccount')).toBeNull();
    });

    // KAN-225: the live invitation opens on the invite host.
    it('links See the invitation to the published invitation', () => {
        renderChoices({ choices: ['join', 'invitation'], joinInviteToken: 'inv', uploadToken: null, wishToken: null, invitationSlug: 'maria-nikos' });

        expect(screen.getByRole('link', { name: /choices\.invitation/ })).toHaveAttribute('href', invitationPublicUrl(SITE_URL, 'maria-nikos'));
        expect(screen.getByRole('img', { name: 'choices.invitation' })).toBeInTheDocument();
    });

    // KAN-332: while the customizable feed is out, the join link's signed-out feed is the invitation.
    it('links See the invitation to the join link feed while the customizable feed is out', () => {
        renderChoices({
            choices: ['join', 'invitation'],
            joinInviteToken: 'inv',
            uploadToken: null,
            wishToken: null,
            invitationSlug: 'maria-nikos',
            invitationFeedPath: routes.qrFeed('scanned'),
        });

        expect(screen.getByRole('link', { name: /choices\.invitation/ })).toHaveAttribute('href', routes.qrFeed('scanned'));
    });
});
