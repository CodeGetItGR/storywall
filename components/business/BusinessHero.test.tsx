import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BusinessHero } from '@/components/business/BusinessHero';
import messages from '@/messages/en.json';

function renderHero(overrides: Partial<React.ComponentProps<typeof BusinessHero>> = {}) {
    const props = {
        name: 'Studio Lumen',
        logoUrl: null,
        vendorType: 'PHOTOGRAPHER' as const,
        partner: false,
        profileState: 'ready' as const,
        canEdit: true,
        onEditAction: vi.fn(),
        onRetryProfileAction: vi.fn(),
        ...overrides,
    };
    render(
        <NextIntlClientProvider locale="en" messages={messages} timeZone="Europe/Athens">
            <BusinessHero {...props} />
        </NextIntlClientProvider>,
    );
    return props;
}

describe('BusinessHero', () => {
    afterEach(cleanup);

    it('shows the business name and type', () => {
        renderHero();
        expect(screen.getByText('Studio Lumen')).toBeInTheDocument();
        expect(screen.getByText('Photographer')).toBeInTheDocument();
    });

    it('shows Partner for a partner', () => {
        renderHero({ partner: true });
        expect(screen.getByText('Partner')).toBeInTheDocument();
    });

    it('shows no Partner pill for a non-partner', () => {
        renderHero();
        expect(screen.queryByText('Partner')).toBeNull();
    });

    it('opens the details from the whole row once they loaded', () => {
        const { onEditAction } = renderHero();
        const row = screen.getByRole('button', { name: /Studio Lumen/ });
        expect(row).toHaveAccessibleDescription('Edit');
        fireEvent.click(row);
        expect(onEditAction).toHaveBeenCalledTimes(1);
    });

    it('keeps the row off while the details load', () => {
        const { onEditAction } = renderHero({ profileState: 'loading' });
        const edit = screen.getByRole('button', { name: /Studio Lumen/ });
        expect(edit).toBeDisabled();
        fireEvent.click(edit);
        expect(onEditAction).not.toHaveBeenCalled();
    });

    it('offers a retry in place of Edit when the details failed to load', () => {
        const { onRetryProfileAction } = renderHero({ profileState: 'failed' });
        expect(screen.queryByRole('button', { name: /Studio Lumen/ })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Reload details' }));
        expect(onRetryProfileAction).toHaveBeenCalledTimes(1);
    });

    it('hides Edit without a profile, where the setup card offers it', () => {
        renderHero({ canEdit: false });
        expect(screen.queryByRole('button')).toBeNull();
    });

    it('falls back to "Your business" without a name, and shows no type without one', () => {
        renderHero({ name: null, vendorType: null });
        expect(screen.getByText('Your business')).toBeInTheDocument();
        expect(screen.queryByText('Photographer')).toBeNull();
    });
});
