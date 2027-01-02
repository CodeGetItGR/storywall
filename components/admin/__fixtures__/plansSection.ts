import { eventPlanFixture } from '@/components/admin/__fixtures__/extensionPlans';
import type { PlansSectionState } from '@/hooks/usePlansSection';
import type { PlanTierResponseDto, PlatformEventTypeResponseDto, PriceTableResponseDto } from '@/lib/api/types';

const option = (kind: 'INITIAL' | 'EXTENSION', priceAmountMinor: number | null) =>
    priceAmountMinor === null
        ? []
        : [{ id: `${kind}-12`, kind, months: 12, priceAmountMinor, promoPriceAmountMinor: null, sortOrder: 0, active: true }];

export function eventTypeFixture(eventTypeKey: string, en: string, el: string, isEnabled = true): PlatformEventTypeResponseDto {
    return { eventTypeKey, name: { en, el }, isEnabled, sortOrder: 0 } as unknown as PlatformEventTypeResponseDto;
}

export const EVENT_TYPES = [
    eventTypeFixture('WEDDING', 'Wedding', 'Γάμος'),
    eventTypeFixture('BAPTISM', 'Baptism', 'Βάπτιση'),
    eventTypeFixture('REUNION', 'Reunion', 'Επανένωση', false),
];

// The plan list as the server sends it beside a table: a plan per row that was ever on sale, and the old ones.
export function plansOfTable(table: PriceTableResponseDto): PlanTierResponseDto[] {
    const made = table.rows
        .filter((row) => row.code !== null)
        .map((row) =>
            eventPlanFixture({
                id: `plan-${row.code}`,
                code: row.code!,
                name: `${row.product} ${row.guests ?? ''}`.trim(),
                product: row.product,
                maxMembers: row.guests,
                storageBytes: row.storageBytes,
                paidEventCount: row.paidEvents,
                moduleKeys: ['posts', 'gallery', 'save_my_date', 'rsvp'],
                isPublic: row.status === 'LIVE',
                initialOptions: option('INITIAL', row.priceAmountMinor),
                extensionOptions: option('EXTENSION', row.extensionPriceAmountMinor),
            }),
        );
    const old = table.oldPlans.map((plan) =>
        eventPlanFixture({
            id: plan.id,
            code: plan.code,
            name: plan.name,
            product: plan.product,
            maxMembers: plan.guests,
            storageBytes: plan.storageBytes,
            moduleKeys: ['posts', 'gallery', 'wishbook'],
            isPublic: plan.onSale,
            isAssignable: plan.assignable,
            initialOptions: option('INITIAL', plan.priceAmountMinor),
        }),
    );
    return [...made, ...old];
}

const MODULES = ['posts', 'gallery', 'wishbook'].map((moduleKey, sortOrder) => ({
    id: moduleKey,
    moduleKey,
    name: moduleKey,
    sortOrder,
    isActive: true,
}));

// GET /api/admin/event-types/{key}/modules
export const MODULE_MATRIX = MODULES.map(({ moduleKey }) => ({ moduleKey, applicability: 'DEFAULT_ON', defaultConfig: null }));

function noop() {}

// What usePlansSection gives one event type's pane.
export function plansSectionFixture(plans: PlanTierResponseDto[]): PlansSectionState {
    const handMade = plans.filter((plan) => !plan.product);
    return {
        orderedEventTypes: EVENT_TYPES,
        allPlans: plans,
        handMadePlans: handMade,
        plansUpdatedAt: 1,
        visiblePlans: handMade,
        statusFilter: 'ALL',
        setStatusFilter: noop,
        statusCounts: { ALL: handMade.length, LIVE: handMade.length, HIDDEN: 0, ARCHIVED: 0 },
        canReorder: true,
        movePlan: noop,
        reorderPlan: noop,
        moveError: null,
        selectEventType: noop,
        modules: MODULES,
        unlocks: [],
    } as unknown as PlansSectionState;
}
