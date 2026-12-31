'use client';

import { useList } from '@refinedev/core';
import { type ChangeEvent, useCallback, useEffect, useMemo, useState } from 'react';

import { useAdminPaidServices, useAdminPlatformEventTypes, useAdminPlatformModules } from '@/hooks/useAdmin';
import { usePlanTierMove } from '@/hooks/useAdminReorder';
import { formatPlansHash, parsePlansHash, type PlansView } from '@/lib/adminPlansRouting';
import { type Visibility, visibilityOf } from '@/lib/adminVisibility';
import type { PlanTierResponseDto } from '@/lib/api/types';
import { pushPageEntry } from '@/lib/overlayHistory';

export type PlanStatusFilterValue = Visibility | 'ALL';

function currentView(): PlansView {
    if (typeof window === 'undefined') return { view: 'eventType', key: null };
    return parsePlansHash(window.location.hash);
}

export function usePlansSection() {
    const [view, setViewState] = useState<PlansView>(currentView);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<PlanStatusFilterValue>('ALL');

    const eventTypesQuery = useAdminPlatformEventTypes();
    const modulesQuery = useAdminPlatformModules();
    const unlocksQuery = useAdminPaidServices('MODULE_UNLOCK', true);
    const { result: plansResult, query: plansQuery } = useList<PlanTierResponseDto>({
        resource: 'plan-tiers',
        dataProviderName: 'plan-tiers',
        filters: [
            { field: 'scope', operator: 'eq', value: 'EVENT' },
            { field: 'includeArchived', operator: 'eq', value: true },
        ],
        pagination: { mode: 'off' },
    });

    useEffect(() => {
        function syncFromHash() {
            setViewState(currentView());
        }
        window.addEventListener('hashchange', syncFromHash);
        return () => window.removeEventListener('hashchange', syncFromHash);
    }, []);

    const setView = useCallback((next: PlansView) => {
        setViewState(next);
        const hash = formatPlansHash(next);
        if (window.location.hash !== hash) pushPageEntry(hash);
    }, []);

    const orderedEventTypes = useMemo(
        () => [...(eventTypesQuery.data ?? [])].sort((left, right) => left.sortOrder - right.sortOrder),
        [eventTypesQuery.data],
    );
    const allPlans = useMemo(() => [...plansResult.data].sort((left, right) => left.sortOrder - right.sortOrder), [plansResult.data]);

    // `#plans` with no key resolves to the first enabled type once types load.
    const selectedEventTypeKey = useMemo(() => {
        if (view.view !== 'eventType') return null;
        if (view.key) return view.key;
        return orderedEventTypes.find((type) => type.isEnabled)?.eventTypeKey ?? orderedEventTypes[0]?.eventTypeKey ?? null;
    }, [orderedEventTypes, view]);

    const selectedEventType = useMemo(
        () => orderedEventTypes.find((type) => type.eventTypeKey === selectedEventTypeKey) ?? null,
        [orderedEventTypes, selectedEventTypeKey],
    );

    const needle = search.trim().toLowerCase();

    const plansForType = useMemo(() => allPlans.filter((plan) => plan.eventTypeKey === selectedEventTypeKey), [allPlans, selectedEventTypeKey]);

    // The plans of a price table are listed there, not among the ones made by hand.
    const handMadePlans = useMemo(() => plansForType.filter((plan) => !plan.product), [plansForType]);

    const visiblePlans = useMemo(
        () =>
            handMadePlans.filter((plan) => {
                if (statusFilter !== 'ALL' && visibilityOf(plan) !== statusFilter) return false;
                if (!needle) return true;
                return plan.name.toLowerCase().includes(needle) || plan.code.toLowerCase().includes(needle);
            }),
        [handMadePlans, needle, statusFilter],
    );

    const move = usePlanTierMove(handMadePlans);
    // Arrows move a plan within all of its event type's plans, so they only work while nothing is hidden.
    const canReorder = !needle && statusFilter === 'ALL' && !move.isPending;

    const statusCounts = useMemo(() => {
        const counts: Record<PlanStatusFilterValue, number> = { ALL: handMadePlans.length, LIVE: 0, HIDDEN: 0, ARCHIVED: 0 };
        for (const plan of handMadePlans) counts[visibilityOf(plan)] += 1;
        return counts;
    }, [handMadePlans]);

    // The rail filters types by key and by whether any of their plans made by hand match, and counts only those.
    const railEventTypes = useMemo(
        () =>
            orderedEventTypes
                .map((type) => {
                    const typePlans = allPlans.filter((plan) => plan.eventTypeKey === type.eventTypeKey && !plan.product);
                    return { type, liveCount: typePlans.filter((plan) => visibilityOf(plan) === 'LIVE').length, plans: typePlans };
                })
                .filter(({ type, plans }) => {
                    if (!needle) return true;
                    if (type.eventTypeKey.toLowerCase().includes(needle)) return true;
                    return plans.some((plan) => plan.name.toLowerCase().includes(needle) || plan.code.toLowerCase().includes(needle));
                }),
        [allPlans, needle, orderedEventTypes],
    );

    const handleSearchChange = useCallback((event: ChangeEvent<HTMLInputElement>) => setSearch(event.target.value), []);
    const selectEventType = useCallback((key: string) => setView({ view: 'eventType', key }), [setView]);
    const openSettingsModules = useCallback(() => setView({ view: 'settingsModules', key: null }), [setView]);
    const openSettingsEventTypes = useCallback(() => setView({ view: 'settingsEventTypes', key: null }), [setView]);
    const openSettingsLandingCategories = useCallback(() => setView({ view: 'settingsLandingCategories', key: null }), [setView]);
    const openSettingsMemberRoles = useCallback(() => setView({ view: 'settingsMemberRoles', key: null }), [setView]);

    return {
        view,
        selectedEventTypeKey,
        selectedEventType,
        orderedEventTypes,
        railEventTypes,
        allPlans,
        plansForType,
        plansUpdatedAt: plansQuery.dataUpdatedAt,
        visiblePlans: move.arrange(visiblePlans),
        statusFilter,
        setStatusFilter,
        statusCounts,
        canReorder,
        movePlan: move.move,
        reorderPlan: move.reorder,
        moveError: move.error,
        search,
        handleSearchChange,
        selectEventType,
        openSettingsModules,
        openSettingsEventTypes,
        openSettingsLandingCategories,
        openSettingsMemberRoles,
        modules: modulesQuery.data ?? [],
        unlocks: unlocksQuery.data ?? [],
        isLoading: plansQuery.isLoading || eventTypesQuery.isLoading,
        error: plansQuery.error ?? eventTypesQuery.error ?? null,
    };
}

export type PlansSectionState = ReturnType<typeof usePlansSection>;
