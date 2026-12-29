import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { eventPlanFixture, extensionFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { usePlanEditorCard } from '@/hooks/usePlanEditorCard';
import type { PlanProblemDto, PlanTierResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';
import messages from '@/messages/en.json';

const updatePlan = vi.hoisted(() => ({ mutateAsync: vi.fn(), mutation: { error: null, isPending: false, reset: vi.fn() } }));
const idle = vi.hoisted(() => ({ mutateAsync: vi.fn(), mutation: { error: null, isPending: false } }));

vi.mock('@refinedev/core', () => ({ useInvalidate: () => vi.fn(), useUpdate: () => updatePlan, useDelete: () => idle }));
vi.mock('@/hooks/useScrollSpy', () => ({ useScrollSpy: () => null }));
vi.mock('@/hooks/usePlanDurationsEditor', () => ({ usePlanDurationsEditor: () => ({}) }));
vi.mock('@/hooks/usePlanEditorUnlocks', () => ({ usePlanEditorUnlocks: () => ({ createPaidService: idle, updatePaidService: idle }) }));

const text = messages.AdminPage.plans;

const modules: PlatformModuleResponseDto[] = ['posts', 'gallery', 'wishbook'].map((moduleKey, sortOrder) => ({
    id: moduleKey,
    moduleKey,
    name: moduleKey,
    description: null,
    isEnabled: true,
    sortOrder,
}));

const plan = eventPlanFixture({
    id: 'small',
    name: 'Small',
    moduleKeys: ['posts', 'wishbook'],
    maxMembers: 80,
    paidEventCount: 2,
    initialOptions: [extensionFixture({ kind: 'INITIAL', priceAmountMinor: 2_900 })],
    extensionOptions: [extensionFixture()],
});
const dearer = eventPlanFixture({
    id: 'big',
    name: 'Big',
    moduleKeys: ['posts'],
    initialOptions: [extensionFixture({ kind: 'INITIAL', priceAmountMinor: 9_900 })],
});

const onSavedAction = vi.fn();

function wrapper({ children }: { children: React.ReactNode }) {
    return (
        <QueryClientProvider client={new QueryClient()}>
            <NextIntlClientProvider locale="en" messages={messages}>
                {children}
            </NextIntlClientProvider>
        </QueryClientProvider>
    );
}

function renderEditor(edited: PlanTierResponseDto = plan) {
    const eventPlans = [edited, dearer];
    const { result } = renderHook(
        () => usePlanEditorCard({ plan: edited, modules, eventTypes: [], paidServices: [], eventPlans, scope: 'EVENT', onSavedAction }),
        { wrapper },
    );
    const form = document.createElement('form');
    form.innerHTML = `<input name="name" value="${edited.name}"><input name="priceCurrency" value="EUR">`;
    result.current.formRef.current = form;
    const submit = () =>
        act(() => result.current.handleSubmit({ preventDefault: vi.fn(), currentTarget: form } as unknown as React.SubmitEvent<HTMLFormElement>));
    return { result, submit };
}

beforeEach(() => {
    updatePlan.mutateAsync.mockReset().mockResolvedValue({});
    onSavedAction.mockReset();
});

describe('usePlanEditorCard', () => {
    it('shows the notices of the saved plan', () => {
        const { result } = renderEditor();
        expect(result.current.noticeLines).toEqual(['No upgrade from Small to Big. Missing: Wishbook.']);
    });

    it('shows the saved problems, and leaves an empty Durations section to say so itself', () => {
        const none = { moduleKeys: [], kind: null, months: null, minimumAmountMinor: null, currency: null };
        const problems: PlanProblemDto[] = [
            { ...none, code: 'NEEDS_POSTS', moduleKeys: ['stories'] },
            { ...none, code: 'NO_DURATION' },
        ];
        const needsPosts = "Guests can't use these without Posts: Stories.";
        expect(renderEditor().result.current.problemLines).toEqual([]);
        expect(renderEditor({ ...plan, problems }).result.current.problemLines).toEqual([needsPosts, text.durations.empty]);
        expect(renderEditor({ ...plan, problems, initialOptions: [] }).result.current.problemLines).toEqual([needsPosts]);
    });

    it('measures the notices in the confirmation against the plan as the save would leave it', () => {
        const { result, submit } = renderEditor();
        act(() => result.current.handleVisibilityChange('HIDDEN'));
        act(() => result.current.handleLimitsChange({ ...result.current.limits, members: { limited: true, amount: '50' } }));
        submit();
        // Hidden, it has no upgrades to lose. Fewer members reach the events that have paid.
        expect(result.current.pendingSave?.notices).toEqual(['This also changes 2 paid events.']);
    });

    it('keeps the confirmation open when the save is refused', async () => {
        const { result, submit } = renderEditor();
        act(() => result.current.handleVisibilityChange('HIDDEN'));
        submit();
        // A new save starts without the last one's error.
        expect(updatePlan.mutation.reset).toHaveBeenCalled();

        updatePlan.mutateAsync.mockRejectedValueOnce(new Error('refused'));
        await act(async () => {
            await result.current.handleSaveConfirm();
        });
        expect(result.current.pendingSave).not.toBeNull();
        expect(result.current.changeCount).toBeGreaterThan(0);
        expect(onSavedAction).not.toHaveBeenCalled();

        await act(async () => {
            await result.current.handleSaveConfirm();
        });
        expect(result.current.pendingSave).toBeNull();
        expect(onSavedAction).toHaveBeenCalledWith('Small');
    });
});
