'use client';

import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { useRefreshPlans } from '@/hooks/useAdminCoverageOptions';
import { type PlanCreateControls, planCreateRequest } from '@/lib/adminPlanCreate';
import { planPatchFromFormData } from '@/lib/adminPlanEditor';
import { checked } from '@/lib/adminUtils';
import { type Visibility, visibilityFlags } from '@/lib/adminVisibility';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { ModuleKey, PlanScope, PlanTierPatchDto, PlanTierResponseDto } from '@/lib/api/types';

export type PlanCreateDraft = PlanCreateControls & { formData: FormData; visibility: Visibility; moduleKeys: ModuleKey[] };

// The new plan form's requests. The plan is saved hidden, then its lengths, then its modules, and only then takes the
// chosen visibility. So one that fails halfway is never on sale.
export function usePlanCreateSave({ scope, saveDurations }: { scope: PlanScope; saveDurations: (planId: string) => Promise<void> }) {
    const refreshPlans = useRefreshPlans();
    // The plan, once the first request is through. From then on Create updates it.
    const [savedPlan, setSavedPlan] = useState<PlanTierResponseDto | null>(null);
    // Back closes the form even while it saves. The plan on its way then belongs to no form.
    const run = useRef(0);

    const mutation = useMutation({
        mutationFn: async ({ formData, visibility, moduleKeys, ...controls }: PlanCreateDraft) => {
            const startedIn = run.current;
            const { planTiers } = endpoints.admin;
            const plan = savedPlan
                ? await api.patch<PlanTierResponseDto>(
                      planTiers.byId(savedPlan.id),
                      planPatchFromFormData(savedPlan, formData, { ...controls, visibility: 'HIDDEN' }),
                  )
                : await api.post<PlanTierResponseDto>(planTiers.list, planCreateRequest(formData, scope, controls));
            if (run.current === startedIn) setSavedPlan(plan);

            if (scope === 'EVENT') {
                await saveDurations(plan.id);
                // Always, even with none ticked: a plan whose modules are never sent keeps every module.
                const saveModules = () => api.put<PlanTierResponseDto>(planTiers.modules(plan.id), { moduleKeys });
                const stored = await saveModules();
                // A new plan starts with Posts, and taking Posts off takes Schedule and RSVP along. Asked again, the plan keeps
                // the ticked ones, and going on sale says what they need.
                if (moduleKeys.some((key) => !stored.moduleKeys.includes(key))) await saveModules();
            }

            const isDefault = checked(formData, 'isDefault');
            if (visibility === 'HIDDEN' && !isDefault) return;
            const patch: PlanTierPatchDto = { ...visibilityFlags(visibility), ...(isDefault && { isDefault }) };
            await api.patch(planTiers.byId(plan.id), patch);
        },
        onSettled: refreshPlans,
    });

    // True when everything went through and the form is still open.
    async function save(draft: PlanCreateDraft): Promise<boolean> {
        const startedIn = run.current;
        try {
            await mutation.mutateAsync(draft);
        } catch {
            // The form shows `error`.
            return false;
        }
        return run.current === startedIn;
    }

    function reset() {
        run.current += 1;
        setSavedPlan(null);
        mutation.reset();
    }

    return { savedPlan, isSaving: mutation.isPending, error: mutation.error, save, reset };
}
