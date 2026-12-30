import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, expect, it, vi } from 'vitest';

import { eventPlanFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { EventTypePlansTable } from '@/components/admin/plans/EventTypePlansTable';
import messages from '@/messages/en.json';

afterEach(cleanup);

it('shows a member limit only for plans with Posts', () => {
    const plans = [
        eventPlanFixture({ id: 'a', name: 'Up to 80', moduleKeys: ['posts'], maxMembers: 80 }),
        eventPlanFixture({ id: 'b', name: 'No limit', moduleKeys: ['posts'], maxMembers: null }),
        eventPlanFixture({ id: 'c', name: 'Wishes', moduleKeys: ['wishbook'], maxMembers: null }),
        eventPlanFixture({ id: 'd', name: 'Old number', moduleKeys: ['gallery'], maxMembers: 80 }),
    ];
    render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <EventTypePlansTable
                plans={plans}
                allPlans={plans}
                eventTypes={[]}
                onEditClickAction={vi.fn()}
                onDuplicateClickAction={vi.fn()}
                onSelectEventTypeAction={vi.fn()}
                canReorder={false}
                onMoveAction={vi.fn()}
                onReorderAction={vi.fn()}
            />
        </NextIntlClientProvider>,
    );

    const column = screen.getAllByRole('columnheader').findIndex((header) => header.textContent === 'Members');
    const [, ...rows] = screen.getAllByRole('row') as HTMLTableRowElement[];
    expect(rows.map((row) => row.cells[column].textContent)).toEqual(['80', 'Unlimited', '—Not included', '—Not included']);
});
