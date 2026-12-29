import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { PlanLimitFields } from '@/components/admin/PlanLimitFields';
import { NEW_PLAN_LIMITS } from '@/lib/adminPlanLimits';
import messages from '@/messages/en.json';

function Harness({ takesGuests }: { takesGuests: boolean }) {
    const [limits, setLimits] = useState(NEW_PLAN_LIMITS);
    return (
        <form aria-label="plan">
            <PlanLimitFields limits={limits} takesGuests={takesGuests} onChangeAction={setLimits} />
        </form>
    );
}

function renderFields(takesGuests = true) {
    render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <Harness takesGuests={takesGuests} />
        </NextIntlClientProvider>,
    );
    return screen.getByRole<HTMLFormElement>('form');
}

const pick = (group: string, mode: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('radio', { name: mode }));

afterEach(cleanup);

describe('PlanLimitFields', () => {
    it('starts with nothing picked, which holds the form back', () => {
        const form = renderFields();
        for (const radio of screen.getAllByRole('radio')) expect(radio).not.toBeChecked();
        expect(form.checkValidity()).toBe(false);

        pick('Storage', 'Unlimited');
        expect(form.checkValidity()).toBe(false);
        pick('Members', 'Unlimited');
        expect(form.checkValidity()).toBe(true);
    });

    it('wants a number above 0, in GB at first', () => {
        const form = renderFields(false);
        pick('Storage', 'Up to');
        expect(screen.getByRole('combobox', { name: 'Unit' })).toHaveValue('GB');
        expect(form.checkValidity()).toBe(false);

        const amount = screen.getByRole('spinbutton', { name: 'Storage' });
        fireEvent.change(amount, { target: { value: '0' } });
        expect(form.checkValidity()).toBe(false);
        fireEvent.change(amount, { target: { value: '0.5' } });
        expect(form.checkValidity()).toBe(true);
    });

    it('takes whole members only', () => {
        const form = renderFields();
        pick('Storage', 'Unlimited');
        pick('Members', 'Up to');
        const amount = screen.getByRole('spinbutton', { name: 'Members' });
        fireEvent.change(amount, { target: { value: '1.5' } });
        expect(form.checkValidity()).toBe(false);
        fireEvent.change(amount, { target: { value: '80' } });
        expect(form.checkValidity()).toBe(true);
    });

    it('asks for no members on a plan that takes no guests', () => {
        renderFields(false);
        expect(screen.queryByRole('group', { name: 'Members' })).not.toBeInTheDocument();
    });
});
