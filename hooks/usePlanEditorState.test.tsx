import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { eventPlanFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { usePlanEditorState } from '@/hooks/usePlanEditorState';
import { planLimitsOf } from '@/lib/adminPlanLimits';
import type { PlanTierResponseDto } from '@/lib/api/types';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

function editorOf(plan: PlanTierResponseDto) {
    const { result } = renderHook(() => usePlanEditorState({ plan, modules: [], eventTypes: [], scope: 'EVENT' }));
    // The fields that live in the form itself.
    const form = document.createElement('form');
    form.innerHTML = '<input name="name"><input name="priceCurrency">';
    form.querySelectorAll('input')[0].value = plan.name;
    form.querySelectorAll('input')[1].value = plan.priceCurrency ?? '';
    result.current.formRef.current = form;
    return result;
}

describe('usePlanEditorState', () => {
    const plan = eventPlanFixture({ storageBytes: 5 * 1024 ** 3, maxMembers: 80, moduleKeys: ['posts'] });

    it('counts a changed limit, and forgets it when it is put back', () => {
        const result = editorOf(plan);
        const saved = planLimitsOf(plan);

        act(() => result.current.handleLimitsChange({ ...saved, members: { limited: false, amount: '' } }));
        expect(result.current.changeCount).toBe(1);
        expect(result.current.controls.limits).toEqual({ storageBytes: 5 * 1024 ** 3, maxMembers: null });

        act(() => result.current.handleLimitsChange(saved));
        expect(result.current.changeCount).toBe(0);
    });

    it('does not count a limit with no number yet', () => {
        const result = editorOf(plan);
        const { storage, members } = planLimitsOf(plan);
        act(() => result.current.handleLimitsChange({ members, storage: { ...storage, amount: '' } }));
        expect(result.current.changeCount).toBe(0);
    });

    it('adds up changes from the form, the switches and the limits', () => {
        const result = editorOf(plan);
        const { storage, members } = planLimitsOf(plan);
        act(() => result.current.handleGiftableChange(true));
        act(() => result.current.handleLimitsChange({ members, storage: { ...storage, amount: '10' } }));
        expect(result.current.changeCount).toBe(2);
        expect(result.current.canSave).toBe(true);

        act(() => result.current.resetChanges());
        expect(result.current.changeCount).toBe(0);
    });
});
