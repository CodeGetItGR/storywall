import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { eventPlanFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { PlanCreateNewForm } from '@/components/admin/PlanCreateNewForm';
import { ApiError } from '@/lib/api/client';
import type { PlatformEventTypeResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';
import messages from '@/messages/en.json';

const api = vi.hoisted(() => ({ post: vi.fn(), patch: vi.fn(), put: vi.fn() }));

vi.mock('@refinedev/core', () => ({ useInvalidate: () => vi.fn().mockResolvedValue(undefined) }));
vi.mock('@/hooks/useAppConfig', async (importOriginal) => ({ ...(await importOriginal<object>()), invalidatePublicConfig: vi.fn() }));
vi.mock('@/hooks/useEventTypeModuleMatrix', () => ({ useEventTypeModuleMatrix: () => ({ data: undefined }) }));
vi.mock('@/lib/api/client', async (importOriginal) => ({ ...(await importOriginal<object>()), api }));

const text = messages.AdminPage;

const eventTypes: PlatformEventTypeResponseDto[] = [
    {
        id: 'wedding',
        eventTypeKey: 'WEDDING',
        name: { en: 'Wedding', el: 'Γάμος' },
        tagline: {},
        icon: 'heart',
        accentToken: 'rose',
        voice: {} as never,
        isEnabled: true,
        sortOrder: 0,
        imageUrl: null,
    },
];

const modules: PlatformModuleResponseDto[] = ['posts', 'gallery', 'schedule', 'wishbook'].map((moduleKey, sortOrder) => ({
    id: moduleKey,
    moduleKey,
    name: moduleKey,
    description: null,
    isEnabled: true,
    sortOrder,
}));

const onCreatedAction = vi.fn();

function renderForm() {
    render(
        <QueryClientProvider client={new QueryClient()}>
            <NextIntlClientProvider locale="en" messages={messages}>
                <PlanCreateNewForm
                    open
                    onCloseAction={vi.fn()}
                    onCreatedAction={onCreatedAction}
                    plans={[]}
                    eventTypes={eventTypes}
                    modules={modules}
                    scope="EVENT"
                    initialEventTypeKey="WEDDING"
                />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
}

const field = (name: string) => document.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
const months = () => screen.getByRole('spinbutton', { name: text.plans.durations.months });
const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } });
const pick = (group: string, mode: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('radio', { name: mode }));
const create = () => fireEvent.click(screen.getByRole('button', { name: text.plans.create.submit }));

function fillIn() {
    type(field('name'), 'Classic');
    type(months(), '6');
    type(screen.getByRole('spinbutton', { name: text.plans.durations.price }), '49');
}

beforeEach(() => {
    api.post
        .mockReset()
        .mockImplementation(async (path: string, body: object) =>
            path.endsWith('/coverage-options')
                ? { id: 'length-1', ...body }
                : eventPlanFixture({ id: 'plan-1', name: 'Classic', code: 'CLASSIC', isPublic: false }),
        );
    api.patch.mockReset().mockResolvedValue(eventPlanFixture({ id: 'plan-1', name: 'Classic', code: 'CLASSIC' }));
    api.put.mockReset().mockImplementation(async (_path: string, body: object) => eventPlanFixture({ id: 'plan-1', ...body }));
    onCreatedAction.mockReset();
});
afterEach(cleanup);

describe('PlanCreateNewForm', () => {
    it('sends nothing until every limit is picked, and counts storage in GB', async () => {
        renderForm();
        fillIn();
        fireEvent.click(screen.getByRole('checkbox', { name: 'posts' }));

        create();
        expect(api.post).not.toHaveBeenCalled();
        pick('Storage', 'Up to');
        type(screen.getByRole('spinbutton', { name: 'Storage' }), '5');
        create();
        expect(api.post).not.toHaveBeenCalled();

        pick('Members', 'Unlimited');
        create();
        await waitFor(() => expect(onCreatedAction).toHaveBeenCalledWith('Classic'));
        expect(api.post.mock.calls[0][1]).toMatchObject({ code: 'CLASSIC', storageBytes: 5 * 1024 ** 3, maxMembers: null, isPublic: false });
        expect(api.put).toHaveBeenCalledWith('/api/admin/plan-tiers/plan-1/modules', { moduleKeys: ['posts', 'gallery', 'schedule'] });
    });

    it('asks for Members only with Posts', () => {
        renderForm();
        expect(screen.queryByRole('group', { name: 'Members' })).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('checkbox', { name: 'posts' }));
        expect(screen.getByRole('group', { name: 'Members' })).toBeInTheDocument();
    });

    it('says the plan was saved as hidden and why, and finishes the same plan the next time', async () => {
        renderForm();
        fillIn();
        pick('Storage', 'Unlimited');
        const problem = { code: 'NOTHING_TO_OPEN', moduleKeys: [], kind: null, months: null, minimumAmountMinor: null, currency: null };
        api.patch.mockRejectedValueOnce(new ApiError(409, { errorCode: 5231, details: { problems: [problem] } }));

        create();
        expect(await screen.findByText("Classic was saved as hidden. It isn't on sale.")).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent("Guests can't open anything on this plan.");
        expect(onCreatedAction).not.toHaveBeenCalled();
        expect(field('code')).toHaveAttribute('readonly');
        expect(months()).toHaveAttribute('readonly');

        fireEvent.click(screen.getByRole('checkbox', { name: 'wishbook' }));
        create();
        await waitFor(() => expect(onCreatedAction).toHaveBeenCalledWith('Classic'));
        // One plan and one length, from the first time.
        expect(api.post).toHaveBeenCalledTimes(2);
        expect(api.put).toHaveBeenLastCalledWith('/api/admin/plan-tiers/plan-1/modules', { moduleKeys: ['wishbook'] });
        expect(api.patch.mock.calls.at(-1)).toEqual(['/api/admin/plan-tiers/plan-1', { isPublic: true, isAssignable: true }]);
    });

    // The server can change a saved billing period but not empty it.
    it('offers no billing period only until the plan is saved with one', async () => {
        const saved = eventPlanFixture({ id: 'plan-1', name: 'Classic', code: 'CLASSIC', isPublic: false, billingPeriod: 'ONE_TIME' });
        api.post.mockImplementation(async (path: string, body: object) => (path.endsWith('/coverage-options') ? { id: 'length-1', ...body } : saved));
        renderForm();
        fillIn();
        pick('Storage', 'Unlimited');
        const period = document.querySelector<HTMLSelectElement>('[name="billingPeriod"]')!;
        const values = () => [...period.options].map((option) => option.value);
        expect(values()).toContain('');
        fireEvent.change(period, { target: { value: 'ONE_TIME' } });

        api.patch.mockRejectedValueOnce(new Error('refused'));
        create();
        await screen.findByText("Classic was saved as hidden. It isn't on sale.");
        expect(values()).not.toContain('');
        expect(period.value).toBe('ONE_TIME');
    });

    it('gives its notices once the plan has a name', () => {
        renderForm();
        expect(screen.queryByText('No extension on sale.')).not.toBeInTheDocument();
        type(field('name'), 'Classic');
        expect(screen.getByText('No extension on sale.')).toBeInTheDocument();
    });
});
