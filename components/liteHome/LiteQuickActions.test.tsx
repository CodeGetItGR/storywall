import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LiteQuickActions } from '@/components/liteHome/LiteQuickActions';
import type { LiteHomeState } from '@/hooks/useLiteHome';
import type { EventDetailResponseDto, QrLinkResponseDto } from '@/lib/api/types';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('next/navigation', () => ({ usePathname: () => '/events/e1/tools/gallery' }));
vi.mock('@/hooks/useQrCardTemplates', () => ({ useQrCardHref: () => null }));
vi.mock('@/hooks/useShareLink', () => ({ useShareLink: (url: string) => url }));
vi.mock('@/components/manage/invitations/QrCodeCard', () => ({
    QrCodeCard: ({ qrLink }: { qrLink: QrLinkResponseDto }) => <p>{qrLink.publicUrl}</p>,
}));

afterEach(cleanup);

const guestLink = { id: 'q1', targetType: 'GUEST', status: 'ACTIVE', publicUrl: 'https://storywall.gr/q/abc' } as QrLinkResponseDto;

function home(overrides: Partial<LiteHomeState> = {}): LiteHomeState {
    return {
        isHome: true,
        event: { id: 'e1', title: 'Anna & Nick' } as EventDetailResponseDto,
        tabs: null,
        actions: ['qr', 'share', 'download', 'upgrade'],
        phoneActions: ['download'],
        cover: { addHref: '/events/e1/manage?tab=settings', editHref: null },
        guestLink,
        upgradeHref: '/events/e1/manage?tab=plan',
        onDownload: vi.fn(),
        ...overrides,
    };
}

const desktop = () => within(screen.getByTestId('lite-actions-desktop'));
const phone = () => within(screen.getByTestId('lite-actions-phone'));

describe('LiteQuickActions', () => {
    it('labels every action on desktop', () => {
        render(<LiteQuickActions home={home()} />);
        expect(screen.queryByRole('heading')).toBeNull();
        expect(screen.getByRole('region', { name: 'actionsTitle' })).toBeInTheDocument();
        for (const label of ['actions.qr', 'actions.share', 'actions.download', 'actions.upgrade']) {
            expect(desktop().getByText(label)).toBeInTheDocument();
        }
    });

    it('downloads everything through the page, from either list', () => {
        const onDownload = vi.fn();
        render(<LiteQuickActions home={home({ onDownload })} />);
        fireEvent.click(desktop().getByRole('button', { name: 'actions.download' }));
        fireEvent.click(phone().getByRole('button', { name: 'actions.download' }));
        expect(onDownload).toHaveBeenCalledTimes(2);
    });

    it('opens the guest code in a sheet', () => {
        render(<LiteQuickActions home={home()} />);
        expect(screen.queryByText(guestLink.publicUrl)).toBeNull();
        fireEvent.click(desktop().getByRole('button', { name: 'actions.qr' }));
        expect(screen.getByRole('heading', { name: 'qrSheetTitle' })).toBeInTheDocument();
        expect(screen.getByText(guestLink.publicUrl)).toBeInTheDocument();
    });

    it('links the upgrade to the plan', () => {
        render(<LiteQuickActions home={home()} />);
        expect(desktop().getByRole('link', { name: 'actions.upgrade' })).toHaveAttribute('href', '/events/e1/manage?tab=plan');
    });

    it('gives phones one row per action the bar has no slot for', () => {
        render(<LiteQuickActions home={home({ phoneActions: ['download', 'share'] })} />);
        expect(screen.getByRole('region', { name: 'actionsTitle' })).not.toHaveClass('hidden');
        expect(screen.getByTestId('lite-actions-phone')).toHaveClass('md:hidden');
        expect(screen.getByTestId('lite-actions-desktop')).toHaveClass('hidden', 'md:flex');
        expect(
            phone()
                .getAllByRole('button')
                .map((row) => row.textContent),
        ).toEqual(['actions.download', 'actions.share']);
    });

    it('is desktop only when phones have nothing to show', () => {
        render(<LiteQuickActions home={home({ phoneActions: [] })} />);
        expect(screen.getByRole('region', { name: 'actionsTitle' })).toHaveClass('hidden', 'md:block');
        expect(screen.queryByTestId('lite-actions-phone')).toBeNull();
    });

    it('shows only the actions it is given', () => {
        render(<LiteQuickActions home={home({ actions: ['download'] })} />);
        expect(screen.queryByText('actions.qr')).toBeNull();
        expect(screen.queryByText('actions.upgrade')).toBeNull();
    });
});
