import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { eventPlanFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { PlanModuleConfigPopover } from '@/components/admin/plans/PlanModuleConfigPopover';
import type { EditableCell } from '@/hooks/usePlanModuleCellDraft';
import messages from '@/messages/en.json';

const api = vi.hoisted(() => ({ get: vi.fn().mockResolvedValue([]), patch: vi.fn(), put: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => ({ ...(await importOriginal<object>()), api }));
vi.mock('@refinedev/core', () => ({ useInvalidate: () => vi.fn().mockResolvedValue(undefined) }));

function openCell(moduleKey: string, moduleKeys: string[], maxMembers: number | null = null) {
    const plan = eventPlanFixture({ id: 'p1', name: 'Wishes', moduleKeys, maxMembers });
    const kind = moduleKeys.includes(moduleKey) ? 'included' : 'excluded';
    render(
        <QueryClientProvider client={new QueryClient()}>
            <NextIntlClientProvider locale="en" messages={messages}>
                <PlanModuleConfigPopover
                    cell={{ planId: 'p1', moduleKey, kind, config: {}, seedConfig: {}, lockedOnKeys: [] } as EditableCell}
                    plan={plan}
                    plans={[plan]}
                    modules={[]}
                    moduleName={moduleKey}
                    anchor={document.body}
                    onCloseAction={vi.fn()}
                />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
}

const toggleIncluded = () => fireEvent.click(screen.getByRole('switch', { name: 'Included in plan' }));
const saveButton = () => screen.getByRole('button', { name: 'Save' });
const membersField = () => screen.queryByRole('group', { name: 'Members' });
const pickMembers = (mode: string) => fireEvent.click(within(membersField()!).getByRole('radio', { name: mode }));

// The confirmation's list of changes: a name, then the value before and after.
function changeRows() {
    const confirmation = screen.getByRole('heading', { name: /^Save changes to .* for Wishes\?$/ }).closest<HTMLElement>('[role="dialog"]')!;
    return within(within(confirmation).getAllByRole('list')[0])
        .getAllByRole('listitem')
        .map((row) => [...row.children].map((part) => part.textContent));
}

afterEach(cleanup);

describe('PlanModuleConfigPopover', () => {
    it('asks for Members when Posts goes on, and lists everything the save changes', async () => {
        openCell('posts', ['wishbook']);
        expect(membersField()).toBeNull();

        toggleIncluded();
        for (const radio of within(membersField()!).getAllByRole('radio')) expect(radio).not.toBeChecked();
        expect(saveButton()).toBeDisabled();

        pickMembers('Up to');
        expect(saveButton()).toBeDisabled();
        fireEvent.change(screen.getByRole('spinbutton', { name: 'Members' }), { target: { value: '80' } });
        fireEvent.click(saveButton());

        expect(await screen.findByText('Gallery')).toBeInTheDocument();
        expect(changeRows()).toEqual([
            ['Included', 'No', 'Yes'],
            ['Gallery', 'No', 'Yes'],
            ['Schedule', 'No', 'Yes'],
            ['Members', '80'],
        ]);
    });

    it('leaves Members out of the list for Unlimited', async () => {
        openCell('posts', ['wishbook', 'gallery', 'schedule']);
        toggleIncluded();
        pickMembers('Unlimited');
        fireEvent.click(saveButton());
        await screen.findByText('Included');
        expect(changeRows()).toEqual([['Included', 'No', 'Yes']]);
    });

    it('lists Members when Unlimited takes a number off the plan', async () => {
        openCell('posts', ['wishbook', 'gallery', 'schedule'], 80);
        toggleIncluded();
        expect(screen.getByRole('spinbutton', { name: 'Members' })).toHaveValue(80);
        pickMembers('Unlimited');
        fireEvent.click(saveButton());
        await screen.findByText('Included');
        expect(changeRows()).toEqual([
            ['Included', 'No', 'Yes'],
            ['Members', 'Unlimited'],
        ]);
    });

    it('lists what leaves with the invitation', async () => {
        openCell('save_my_date', ['save_my_date', 'schedule', 'rsvp', 'gallery']);
        toggleIncluded();
        fireEvent.click(saveButton());
        await screen.findByText('Included');
        expect(changeRows()).toEqual([
            ['Included', 'Yes', 'No'],
            ['Schedule', 'Yes', 'No'],
            ['RSVP', 'Yes', 'No'],
        ]);
    });
});
