import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { InvitationsQrScreen } from '@/components/manage/invitations/InvitationsQrScreen';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/components/manage/nav/ManagePageFrame', () => ({ ManagePageFrame: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('@/components/tools/ModulePageShell', () => ({ ModulePageShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
const ctx = vi.hoisted(() => ({ isHost: false, status: 'ACTIVE', hasInvitation: true, feedEditor: true }));
vi.mock('@/components/routing/EventRouteGate', () => ({
    useEventRouteContext: () => ({
        eventId: 'e1',
        activeEvent: {
            id: 'e1',
            status: ctx.status,
            modules: [{ moduleKey: 'save_my_date', isAvailable: ctx.hasInvitation }],
            schedule: { coverageEndsAt: '2099-01-01T00:00:00Z' },
        },
        isHost: ctx.isHost,
    }),
}));
vi.mock('@/providers/FeedEditorFlagProvider', () => ({ useFeedEditorEnabled: () => ctx.feedEditor }));
const links = vi.hoisted(() => ({
    data: [] as Record<string, unknown>[],
}));
const calls = vi.hoisted(() => ({ stats: [] as unknown[], usage: [] as unknown[], upgrades: [] as unknown[] }));
vi.mock('@/hooks/useQrLinks', () => ({
    useEventQrLinks: () => ({
        data: links.data,
        isLoading: false,
    }),
    useEventQrLinkStats: (eventId: string | null) => {
        calls.stats.push(eventId);
        return { data: [], isLoading: false };
    },
}));
vi.mock('@/hooks/useUsage', () => ({
    useEventUsage: (eventId: string | null) => {
        calls.usage.push(eventId);
        return { data: null, isLoading: false };
    },
}));
vi.mock('@/hooks/useBilling', () => ({
    useUpgradeOptions: (_: string | null, enabled: boolean) => {
        calls.upgrades.push(enabled);
        return { data: [], isLoading: false };
    },
}));
vi.mock('@/hooks/useIsPrimaryHost', () => ({ useIsPrimaryHost: () => ctx.isHost }));
vi.mock('@/hooks/useAppConfig', () => ({ useAppConfig: () => ({ data: { planTiers: [] } }) }));
const rows = vi.hoisted(() => ({ canWrite: [] as boolean[] }));
vi.mock('@/components/manage/invitations/ShareLinkPanel', () => ({
    ShareLinkPanel: ({ canWrite }: { canWrite: boolean }) => {
        rows.canWrite.push(canWrite);
        return <p>row</p>;
    },
}));
vi.mock('@/components/ui/AppLink', () => ({
    AppLink: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

const joinLink = { id: 'q1', targetType: 'EVENT_JOIN', label: 'Table', labelKey: null, publicUrl: 'https://x/q1' };

beforeEach(() => {
    links.data = [joinLink];
    ctx.status = 'ACTIVE';
    ctx.hasInvitation = true;
    ctx.feedEditor = true;
    calls.stats = [];
    calls.usage = [];
    calls.upgrades = [];
    rows.canWrite = [];
});
afterEach(cleanup);

describe('InvitationsQrScreen for a planner', () => {
    it('shows the links read-only and skips every host-only call', () => {
        ctx.isHost = false;
        render(<InvitationsQrScreen />);
        expect(screen.getByText('row')).toBeTruthy();
        expect(rows.canWrite).toEqual([false]);
        expect(calls.stats.every((id) => id === null)).toBe(true);
        expect(calls.usage.every((id) => id === null)).toBe(true);
        expect(calls.upgrades.every((enabled) => enabled === false)).toBe(true);
        expect(screen.queryByText('qr.readOnly')).toBeNull();
    });

    it('keeps the host screen as it was', () => {
        ctx.isHost = true;
        render(<InvitationsQrScreen />);
        expect(rows.canWrite).toEqual([true]);
        expect(calls.stats).toContain('e1');
        expect(calls.usage).toContain('e1');
        expect(calls.upgrades).toEqual([true]);
    });
});

describe('InvitationsQrScreen links', () => {
    // An upgraded lite event keeps its guest code next to its new join code; it is not an invitation.
    it('never lists the guest code', () => {
        ctx.isHost = true;
        links.data = [joinLink, { id: 'g1', targetType: 'GUEST', label: null, labelKey: 'guest', publicUrl: 'https://x/g1' }];
        render(<InvitationsQrScreen />);
        expect(screen.getAllByText('row')).toHaveLength(1);
    });
});

describe('InvitationsQrScreen What guests see', () => {
    it("puts the invitation on a host's list, with Edit opening it on the feed", () => {
        ctx.isHost = true;
        render(<InvitationsQrScreen />);
        expect(screen.getByRole('heading', { name: 'invitationsQr.guestsSee' })).toBeTruthy();
        expect(screen.getByText('choices.join')).toBeTruthy();
        expect(screen.getByText('choices.invitation')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'invitation.edit' })).toHaveAttribute('href', '/events/e1/feed?edit=blocks');
    });

    it('leaves the invitation out when the event does not have it', () => {
        ctx.isHost = true;
        ctx.hasInvitation = false;
        render(<InvitationsQrScreen />);
        expect(screen.getByText('choices.join')).toBeTruthy();
        expect(screen.queryByText('choices.invitation')).toBeNull();
    });

    // The demo: its scan page has no signed-out feed to open.
    it('leaves the invitation out where the feed editor is off', () => {
        ctx.isHost = true;
        ctx.feedEditor = false;
        render(<InvitationsQrScreen />);
        expect(screen.getByText('choices.join')).toBeTruthy();
        expect(screen.queryByText('choices.invitation')).toBeNull();
    });

    it('offers no Edit on an event that can no longer change', () => {
        ctx.isHost = true;
        ctx.status = 'ARCHIVED';
        render(<InvitationsQrScreen />);
        expect(screen.getByText('choices.invitation')).toBeTruthy();
        expect(screen.queryByRole('link', { name: 'invitation.edit' })).toBeNull();
    });

    it('shows a planner the same list, without Edit', () => {
        ctx.isHost = false;
        render(<InvitationsQrScreen />);
        expect(screen.getByText('choices.join')).toBeTruthy();
        expect(screen.getByText('choices.invitation')).toBeTruthy();
        expect(screen.queryByRole('link', { name: 'invitation.edit' })).toBeNull();
    });
});
