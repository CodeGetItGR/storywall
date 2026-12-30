import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PlanModuleIncludedSwitch } from '@/components/admin/plans/PlanModuleIncludedSwitch';
import en from '@/messages/en.json';

const onIncludedChangeAction = vi.fn();

function renderSwitch(bringerName: string | null) {
    return render(
        <NextIntlClientProvider locale="en" messages={en}>
            <PlanModuleIncludedSwitch included bringerName={bringerName} onIncludedChangeAction={onIncludedChangeAction} />
        </NextIntlClientProvider>,
    );
}

afterEach(() => {
    cleanup();
    onIncludedChangeAction.mockClear();
});

describe('PlanModuleIncludedSwitch', () => {
    it('is on and locked, and says what brings the module', () => {
        renderSwitch('Posts');
        const included = screen.getByRole('switch', { name: 'Included in plan' });
        expect(included).toBeChecked();
        expect(included).toBeDisabled();
        expect(screen.getByText('Comes with Posts.')).toBeInTheDocument();
    });

    it('is a plain switch when nothing brings the module', () => {
        renderSwitch(null);
        expect(screen.queryByText(/Comes with/)).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('switch', { name: 'Included in plan' }));
        expect(onIncludedChangeAction).toHaveBeenCalledWith(false);
    });
});
