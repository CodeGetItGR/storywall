import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { invalidatePublicConfig } from '@/hooks/useAppConfig';
import { auditLogKeys } from '@/lib/adminAuditLog';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { Page } from '@/lib/api/pagination';
import type {
    CalendarSummaryResponseDto,
    CollaborationCodePatchDto,
    CollaborationCodeRequestDto,
    CollaborationCodeResponseDto,
    CollaborationEarningResponseDto,
    CollaboratorBusinessDetailsRequestDto,
    CollaboratorRequestDto,
    CollaboratorResponseDto,
    CommissionTiersRequestDto,
    CostSummaryResponseDto,
    DiscountCodeOptionsDto,
    DiscountCodePatchDto,
    DiscountCodeRequestDto,
    DiscountCodeResponseDto,
    EventDashboardRowDto,
    FunnelChannelRowDto,
    FunnelCohortDto,
    FunnelMetricsResponseDto,
    LinkClickRowDto,
    LinkDiscountCodeRequestDto,
    MarkCollaborationEarningsPaidRequestDto,
    ModuleKey,
    ModuleUsageResponseDto,
    NotificationSweepResponseDto,
    PaidServiceKind,
    PaidServiceResponseDto,
    PlanScope,
    PlanTierDuplicateRequestDto,
    PlanTierPatchDto,
    PlanTierRequestDto,
    PlanTierResponseDto,
    PlanTimelineRowDto,
    PlatformEventTypePatchDto,
    PlatformEventTypeResponseDto,
    PlatformMetricsResponseDto,
    PlatformModulePatchDto,
    PlatformModuleResponseDto,
    ReactionTypeResponseDto,
    SignupChannel,
    TranslationMetricsResponseDto,
    UnprocessedWebhookDto,
    VisitorMetricsDto,
    VoidCollaborationRedemptionRequestDto,
    WithdrawalAdminDto,
    WithdrawalReleaseDto,
    WithdrawalResponseDto,
} from '@/lib/api/types';
import { notificationKeys } from '@/lib/notifications';

export const adminKeys = {
    all: ['admin'] as const,
    planTiers: (scope?: PlanScope, includeArchived?: boolean) => ['admin', 'plan-tiers', scope ?? 'ALL', Boolean(includeArchived)] as const,
    platformModules: ['admin', 'platform-modules'] as const,
    platformEventTypes: ['admin', 'platform-event-types'] as const,
    eventTypeModules: (eventTypeKey: string) => ['admin', 'event-types', eventTypeKey, 'modules'] as const,
    eventTypeModuleChoices: (eventTypeKey: string) => ['admin', 'event-types', eventTypeKey, 'module-choices'] as const,
    priceTable: (eventTypeKey: string) => ['admin', 'price-tables', eventTypeKey] as const,
    priceTableReview: (eventTypeKey: string, request: unknown) => ['admin', 'price-table-reviews', eventTypeKey, request] as const,
    priceSettings: ['admin', 'price-settings'] as const,
    priceSettingsReview: (request: unknown) => ['admin', 'price-settings-reviews', request] as const,
    planTierModuleConfigs: (planId: string) => ['admin', 'plan-tiers', planId, 'module-configs'] as const,
    unprocessedWebhooks: ['admin', 'webhooks', 'unprocessed'] as const,
    notificationSweep: ['admin', 'notifications', 'sweep'] as const,
    withdrawals: ['admin', 'withdrawals'] as const,
    metrics: ['admin', 'metrics'] as const,
    costSummary: ['admin', 'metrics', 'cost-summary'] as const,
    costTimeline: (weeks: number) => ['admin', 'metrics', 'timeline', weeks] as const,
    costCalendar: (since: string, until: string) => ['admin', 'metrics', 'calendar', since, until] as const,
    costCalendarDayEvents: (date: string, page: number, size: number) => ['admin', 'metrics', 'calendar', date, 'events', page, size] as const,
    funnel: (since: string | null, until: string | null, channel: SignupChannel | null) =>
        ['admin', 'metrics', 'funnel', since, until, channel] as const,
    funnelCohorts: (weeks: number, channel: SignupChannel | null) => ['admin', 'metrics', 'funnel', 'cohorts', weeks, channel] as const,
    funnelChannels: (since: string | null, until: string | null) => ['admin', 'metrics', 'funnel', 'channels', since, until] as const,
    visitors: (since: string | null, until: string | null) => ['admin', 'metrics', 'visitors', since, until] as const,
    linkClicks: (since: string | null, until: string | null) => ['admin', 'metrics', 'link-clicks', since, until] as const,
    moduleUsage: (filters: AdminModuleUsageFilters) =>
        ['admin', 'metrics', 'module-usage', filters.since, filters.until, filters.eventTypeKey, filters.planCode] as const,
    translations: (since: string | null, until: string | null) => ['admin', 'metrics', 'translations', since, until] as const,
    paidServices: (kind?: PaidServiceKind, includeArchived?: boolean) => ['admin', 'paid-services', kind ?? 'ALL', Boolean(includeArchived)] as const,
    collaborators: ['admin', 'collaborators'] as const,
    collaboratorCodes: (id: string) => ['admin', 'collaborators', id, 'codes'] as const,
    discountCodes: ['admin', 'discount-codes'] as const,
    discountCodeOptions: ['admin', 'discount-codes', 'options'] as const,
    collaboratorEarnings: (id: string) => ['admin', 'collaborators', id, 'earnings'] as const,
    reactionTypes: (eventTypeKey?: string, includeArchived?: boolean) =>
        ['admin', 'reaction-types', eventTypeKey ?? 'ALL', Boolean(includeArchived)] as const,
};

export function useAdminCollaborators({ enabled = true }: { enabled?: boolean } = {}) {
    return useQuery({
        enabled,
        queryKey: adminKeys.collaborators,
        queryFn: () => api.get<CollaboratorResponseDto[]>(endpoints.admin.collaborators.list),
    });
}

export function useSaveCollaborator() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, input }: { id?: string; input: CollaboratorRequestDto }) =>
            id
                ? api.patch<CollaboratorResponseDto>(endpoints.admin.collaborators.byId(id), input)
                : api.post<CollaboratorResponseDto>(endpoints.admin.collaborators.list, input),
        // Upsert before the refetch so a just-created partner can be selected right away.
        onSuccess: (saved) => upsertCollaborator(queryClient, saved),
    });
}

export function upsertCollaborator(queryClient: ReturnType<typeof useQueryClient>, saved: CollaboratorResponseDto) {
    queryClient.setQueryData<CollaboratorResponseDto[]>(adminKeys.collaborators, (current) =>
        current ? [...current.filter((item) => item.id !== saved.id), saved] : current,
    );
    queryClient.invalidateQueries({ queryKey: adminKeys.collaborators });
}

// Kept apart from the PATCH name/email save so that form can never wipe an IBAN.
export function useSaveCollaboratorBusinessDetails() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: CollaboratorBusinessDetailsRequestDto }) =>
            api.put<CollaboratorResponseDto>(endpoints.admin.collaborators.businessDetails(id), input),
        onSuccess: (saved) => upsertCollaborator(queryClient, saved),
    });
}

export function useCheckCollaboratorVies() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => api.post<CollaboratorResponseDto>(endpoints.admin.collaborators.viesCheck(id)),
        onSuccess: (saved) => upsertCollaborator(queryClient, saved),
    });
}

export function useSaveCollaboratorCommissionTiers() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: CommissionTiersRequestDto }) =>
            api.put<CollaboratorResponseDto>(endpoints.admin.collaborators.commissionTiers(id), input),
        onSuccess: (saved) => upsertCollaborator(queryClient, saved),
    });
}

export function useCollaboratorCodes(collaboratorId: string | null) {
    return useQuery({
        queryKey: adminKeys.collaboratorCodes(collaboratorId ?? ''),
        queryFn: () => api.get<CollaborationCodeResponseDto[]>(endpoints.admin.collaborators.codes(collaboratorId!)),
        enabled: Boolean(collaboratorId),
    });
}

export function useSaveCollaborationCode(collaboratorId: string | null) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, input }: { id?: string; input: CollaborationCodeRequestDto | CollaborationCodePatchDto }) =>
            id
                ? api.patch<CollaborationCodeResponseDto>(endpoints.admin.collaborationCodes.byId(id), input)
                : api.post<CollaborationCodeResponseDto>(endpoints.admin.collaborators.codes(collaboratorId!), input),
        onSuccess: () => {
            if (collaboratorId) queryClient.invalidateQueries({ queryKey: adminKeys.collaboratorCodes(collaboratorId) });
        },
    });
}

export function useAdminDiscountCodes({ enabled = true }: { enabled?: boolean } = {}) {
    return useQuery({
        enabled,
        queryKey: adminKeys.discountCodes,
        queryFn: () => api.get<DiscountCodeResponseDto[]>(endpoints.admin.discountCodes.list),
    });
}

// The event types and plans a code form offers; marketing may read these, unlike the plan admin.
export function useDiscountCodeOptions() {
    return useQuery({
        queryKey: adminKeys.discountCodeOptions,
        queryFn: () => api.get<DiscountCodeOptionsDto>(endpoints.admin.discountCodes.options),
    });
}

export function useSaveDiscountCode() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, input }: { id?: string; input: DiscountCodeRequestDto | DiscountCodePatchDto }) =>
            id
                ? api.patch<DiscountCodeResponseDto>(endpoints.admin.discountCodes.byId(id), input)
                : api.post<DiscountCodeResponseDto>(endpoints.admin.discountCodes.list, input),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminKeys.discountCodes });
        },
    });
}

export function useLinkDiscountCodeToCollaborator(collaboratorId: string | null) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (input: LinkDiscountCodeRequestDto) =>
            api.post<CollaborationCodeResponseDto>(endpoints.admin.collaborators.linkCode(collaboratorId!), input),
        onSuccess: () => {
            if (collaboratorId) queryClient.invalidateQueries({ queryKey: adminKeys.collaboratorCodes(collaboratorId) });
            queryClient.invalidateQueries({ queryKey: adminKeys.discountCodes });
        },
    });
}

export function useCollaboratorEarnings(collaboratorId: string | null) {
    return useQuery({
        queryKey: adminKeys.collaboratorEarnings(collaboratorId ?? ''),
        queryFn: () => api.get<CollaborationEarningResponseDto[]>(endpoints.admin.collaborators.earnings(collaboratorId!)),
        enabled: Boolean(collaboratorId),
    });
}

export function useMarkCollaborationEarningsPaid() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (input: MarkCollaborationEarningsPaidRequestDto) => api.post<void>(endpoints.admin.collaborationEarnings.markPaid, input),
        // Settled, not success: a 5062 refusal means the ledger on screen is stale.
        // The collaborators prefix covers the list (rail totals) and every ledger.
        onSettled: () => queryClient.invalidateQueries({ queryKey: adminKeys.collaborators }),
    });
}

export function useVoidCollaborationRedemption() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ eventId, input }: { eventId: string; input: VoidCollaborationRedemptionRequestDto }) =>
            api.post<void>(endpoints.admin.events.collaborationRedemptionVoid(eventId), input),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminKeys.collaborators });
            queryClient.invalidateQueries({ queryKey: ['admin', 'collaborators'] });
            queryClient.invalidateQueries({ queryKey: ['billing'] });
        },
    });
}

// GET /api/admin/metrics - live platform dashboard counts.
export function useAdminMetrics() {
    return useQuery({
        queryKey: adminKeys.metrics,
        queryFn: () => api.get<PlatformMetricsResponseDto>(endpoints.admin.metrics.snapshot),
    });
}

export function useAdminCostSummary() {
    return useQuery({
        queryKey: adminKeys.costSummary,
        queryFn: () => api.get<CostSummaryResponseDto>(endpoints.admin.metrics.costSummary),
    });
}

export function useAdminCostTimeline(weeks: number) {
    return useQuery({
        queryKey: adminKeys.costTimeline(weeks),
        queryFn: () => api.get<PlanTimelineRowDto[]>(endpoints.admin.metrics.timeline(weeks)),
    });
}

// GET /api/admin/metrics/funnel - conversion funnel for accounts that signed up in the range, optionally from one channel.
export function useAdminFunnel(since: string | null, until: string | null, channel: SignupChannel | null, options: { enabled?: boolean } = {}) {
    return useQuery({
        queryKey: adminKeys.funnel(since, until, channel),
        queryFn: () => api.get<FunnelMetricsResponseDto>(endpoints.admin.metrics.funnel(since, until, channel)),
        placeholderData: keepPreviousData,
        enabled: options.enabled ?? true,
    });
}

export function useAdminFunnelCohorts(weeks: number, channel: SignupChannel | null) {
    return useQuery({
        queryKey: adminKeys.funnelCohorts(weeks, channel),
        queryFn: () => api.get<FunnelCohortDto[]>(endpoints.admin.metrics.funnelCohorts(weeks, channel)),
        placeholderData: keepPreviousData,
    });
}

// GET /api/admin/metrics/funnel/channels - the signup range split by where accounts came from.
export function useAdminFunnelChannels(since: string | null, until: string | null, options: { enabled?: boolean } = {}) {
    return useQuery({
        queryKey: adminKeys.funnelChannels(since, until),
        queryFn: () => api.get<FunnelChannelRowDto[]>(endpoints.admin.metrics.funnelChannels(since, until)),
        placeholderData: keepPreviousData,
        enabled: options.enabled ?? true,
    });
}

export function useAdminVisitors(since: string | null, until: string | null, options: { enabled?: boolean } = {}) {
    return useQuery({
        queryKey: adminKeys.visitors(since, until),
        queryFn: () => api.get<VisitorMetricsDto>(endpoints.admin.metrics.visitors(since, until)),
        placeholderData: keepPreviousData,
        enabled: options.enabled ?? true,
    });
}

export function useAdminLinkClicks(since: string | null, until: string | null, options: { enabled?: boolean } = {}) {
    return useQuery({
        queryKey: adminKeys.linkClicks(since, until),
        queryFn: () => api.get<LinkClickRowDto[]>(endpoints.admin.metrics.linkClicks(since, until)),
        placeholderData: keepPreviousData,
        enabled: options.enabled ?? true,
    });
}

// Spring caches the GA answer for an hour; Refresh asks GA again and puts the answer in the same key.
export function useRefreshAdminVisitors() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ since, until }: { since: string | null; until: string | null }) =>
            api.get<VisitorMetricsDto>(endpoints.admin.metrics.visitors(since, until, true)),
        onSuccess: (data, { since, until }) => queryClient.setQueryData(adminKeys.visitors(since, until), data),
    });
}

export type AdminModuleUsageFilters = { since: string | null; until: string | null; eventTypeKey: string; planCode: string };

export function useAdminModuleUsage(filters: AdminModuleUsageFilters, options: { enabled?: boolean } = {}) {
    return useQuery({
        queryKey: adminKeys.moduleUsage(filters),
        queryFn: () => api.get<ModuleUsageResponseDto>(endpoints.admin.metrics.moduleUsage(filters)),
        placeholderData: keepPreviousData,
        enabled: options.enabled ?? true,
    });
}

export function useAdminTranslationUsage(range: { since: string | null; until: string | null }, options: { enabled?: boolean } = {}) {
    return useQuery({
        queryKey: adminKeys.translations(range.since, range.until),
        queryFn: () => api.get<TranslationMetricsResponseDto>(endpoints.admin.metrics.translations(range)),
        placeholderData: keepPreviousData,
        enabled: options.enabled ?? true,
    });
}

export function useAdminCostCalendar({ since, until }: { since: string; until: string }) {
    return useQuery({
        queryKey: adminKeys.costCalendar(since, until),
        queryFn: () => api.get<CalendarSummaryResponseDto>(endpoints.admin.metrics.calendar(since, until)),
    });
}

export function useAdminCostCalendarDayEvents({ date, page, size }: { date: string | null; page: number; size: number }) {
    return useQuery({
        queryKey: adminKeys.costCalendarDayEvents(date ?? '', page, size),
        queryFn: () => api.get<Page<EventDashboardRowDto>>(endpoints.admin.metrics.calendarDayEvents(date!, page, size)),
        enabled: Boolean(date),
    });
}

// POST /api/admin/orders/{orderId}/settle — marks an order paid with no provider
// payment behind it (bank transfer, comped event, lost webhook) and activates the
// event exactly as a real payment would. On the MANUAL provider used in dev and
// staging this is the only way an event ever leaves DRAFT.
export function useSettleOrder() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (orderId: string) => api.post<void>(endpoints.admin.orders.settle(orderId)),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminKeys.unprocessedWebhooks });
            // The settled order belongs to an event whose billing/status just moved.
            queryClient.invalidateQueries({ queryKey: ['events'] });
            queryClient.invalidateQueries({ queryKey: ['billing'] });
            queryClient.invalidateQueries({ queryKey: adminKeys.metrics });
        },
    });
}

// GET /api/admin/webhooks/unprocessed — deliveries received but never processed,
// i.e. settlements the platform may have lost. The remedy is usually settle above.
export function useUnprocessedWebhooks() {
    return useQuery({
        queryKey: adminKeys.unprocessedWebhooks,
        queryFn: () => api.get<UnprocessedWebhookDto[]>(endpoints.admin.webhooks.unprocessed),
    });
}

export function useReplayWebhook() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ provider, providerEventId }: { provider: string; providerEventId: string }) =>
            api.post<void>(endpoints.admin.webhooks.replay(provider, providerEventId)),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminKeys.unprocessedWebhooks });
            queryClient.invalidateQueries({ queryKey: ['events'] });
            queryClient.invalidateQueries({ queryKey: ['billing'] });
        },
    });
}

// POST /api/admin/notifications/sweep — runs the same quota/tip notification
// rules as the scheduler. It is deduplicated server-side, so unchanged data
// usually returns zeros after the first run.
export function useRunNotificationSweep() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => api.post<NotificationSweepResponseDto>(endpoints.admin.notifications.sweep),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: notificationKeys.all });
            queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount });
        },
    });
}

// GET /api/admin/withdrawals — the queue of HELD requests, each with the full
// facts sheet the automated decision was based on (guide §9).
export function useAdminWithdrawals() {
    return useQuery({
        queryKey: adminKeys.withdrawals,
        queryFn: () => api.get<WithdrawalAdminDto[]>(endpoints.admin.withdrawals.list),
    });
}

// POST /api/admin/withdrawals/{id}/release — without a body, refunds at the price
// computed at request time. With keepEventDay: true the event-day share is kept
// and a note is required. An EVENT request also deletes the event. 409
// WITHDRAWAL_NOT_HELD if the request isn't currently HELD. There is no withhold:
// the endpoint was removed on 2026-09-23.
export function useReleaseWithdrawal() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ requestId, body }: { requestId: string; body?: WithdrawalReleaseDto }) =>
            api.post<WithdrawalResponseDto>(endpoints.admin.withdrawals.release(requestId), body),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminKeys.withdrawals });
            queryClient.invalidateQueries({ queryKey: ['events'] });
            queryClient.invalidateQueries({ queryKey: ['billing'] });
            queryClient.invalidateQueries({ queryKey: adminKeys.metrics });
        },
    });
}

function planTiersPath(scope?: PlanScope, includeArchived?: boolean): string {
    const searchParams = new URLSearchParams();
    if (scope) searchParams.set('scope', scope);
    if (includeArchived) searchParams.set('includeArchived', 'true');
    const query = searchParams.toString();
    return query ? `${endpoints.admin.planTiers.list}?${query}` : endpoints.admin.planTiers.list;
}

export function useAdminPlanTiers(scope?: PlanScope, includeArchived = false) {
    return useQuery({
        queryKey: adminKeys.planTiers(scope, includeArchived),
        queryFn: () => api.get<PlanTierResponseDto[]>(planTiersPath(scope, includeArchived)),
    });
}

export function useCreatePlanTier() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (input: PlanTierRequestDto) => api.post<PlanTierResponseDto>(endpoints.admin.planTiers.list, input),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminKeys.all });
            invalidatePublicConfig(queryClient);
        },
    });
}

// POST /api/admin/plan-tiers/{id}/duplicate — clones a source plan into one or
// more new plans for other event types in a single call. Replaces the old
// PUT .../event-types "create + restrict" flow entirely. See
// plan-tiers-by-event-type-fe-integration.md §5.
export function useDuplicatePlanTier() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ planId, clones }: { planId: string; clones: PlanTierDuplicateRequestDto['clones'] }) =>
            api.post<PlanTierResponseDto[]>(endpoints.admin.planTiers.duplicate(planId), { clones }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminKeys.planTiers('EVENT', true) });
            invalidatePublicConfig(queryClient);
        },
    });
}

export function useSetPlanModules() {
    const queryClient = useQueryClient();
    const plansKey = adminKeys.planTiers('EVENT', true);

    return useMutation({
        mutationFn: ({ planId, moduleKeys }: { planId: string; moduleKeys: ModuleKey[] }) =>
            api.put<PlanTierResponseDto>(endpoints.admin.planTiers.modules(planId), { moduleKeys }),
        onMutate: async ({ planId, moduleKeys }) => {
            await queryClient.cancelQueries({ queryKey: plansKey });
            const previousPlans = queryClient.getQueryData<PlanTierResponseDto[]>(plansKey);
            queryClient.setQueryData<PlanTierResponseDto[]>(plansKey, (plans = []) =>
                plans.map((plan) => (plan.id === planId ? { ...plan, moduleKeys } : plan)),
            );
            return { previousPlans };
        },
        onError: (_error, _variables, context) => {
            if (context?.previousPlans) queryClient.setQueryData(plansKey, context.previousPlans);
        },
        onSuccess: (updatedPlan) => {
            queryClient.setQueryData<PlanTierResponseDto[]>(plansKey, (plans = []) =>
                plans.map((plan) => (plan.id === updatedPlan.id ? updatedPlan : plan)),
            );
            queryClient.invalidateQueries({ queryKey: auditLogKeys.all });
            invalidatePublicConfig(queryClient);
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: plansKey });
        },
    });
}

export function useUpdatePlanTier() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: PlanTierPatchDto }) =>
            api.patch<PlanTierResponseDto>(endpoints.admin.planTiers.byId(id), input),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminKeys.all });
            invalidatePublicConfig(queryClient);
        },
    });
}

export function useDeletePlanTier() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => api.del<void>(endpoints.admin.planTiers.byId(id)),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminKeys.all });
            invalidatePublicConfig(queryClient);
        },
    });
}

function paidServicesPath(kind?: PaidServiceKind, includeArchived?: boolean): string {
    const searchParams = new URLSearchParams();
    if (kind) searchParams.set('kind', kind);
    if (includeArchived) searchParams.set('includeArchived', 'true');
    const query = searchParams.toString();
    return query ? `${endpoints.admin.paidServices.list}?${query}` : endpoints.admin.paidServices.list;
}

export function useAdminPaidServices(kind?: PaidServiceKind, includeArchived = false, { enabled = true }: { enabled?: boolean } = {}) {
    return useQuery({
        enabled,
        queryKey: adminKeys.paidServices(kind, includeArchived),
        queryFn: () => api.get<PaidServiceResponseDto[]>(paidServicesPath(kind, includeArchived)),
    });
}

function reactionTypesPath(eventTypeKey: string, includeArchived?: boolean): string {
    const searchParams = new URLSearchParams({ eventTypeKey });
    if (includeArchived) searchParams.set('includeArchived', 'true');
    return `${endpoints.admin.reactionTypes.list}?${searchParams.toString()}`;
}

export function useAdminReactionTypes(eventTypeKey: string | undefined, includeArchived = false) {
    return useQuery({
        queryKey: adminKeys.reactionTypes(eventTypeKey, includeArchived),
        queryFn: () => api.get<ReactionTypeResponseDto[]>(reactionTypesPath(eventTypeKey!, includeArchived)),
        enabled: Boolean(eventTypeKey),
    });
}

export function useDeletePaidService() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => api.del<void>(endpoints.admin.paidServices.byId(id)),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminKeys.all });
            invalidatePublicConfig(queryClient);
        },
    });
}

export function useRemoveEventAddon() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ eventId, code }: { eventId: string; code: string }) => api.del<void>(endpoints.admin.events.addon(eventId, code)),
        onSuccess: (_, { eventId }) => {
            queryClient.invalidateQueries({ queryKey: ['events', eventId, 'billing'] });
            queryClient.invalidateQueries({ queryKey: ['billing'] });
        },
    });
}

export function useAdminPlatformModules() {
    return useQuery({
        queryKey: adminKeys.platformModules,
        queryFn: () => api.get<PlatformModuleResponseDto[]>(endpoints.admin.platformModules.list),
    });
}

export function useUpdatePlatformModule() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ moduleKey, input }: { moduleKey: string; input: PlatformModulePatchDto }) =>
            api.patch<PlatformModuleResponseDto>(endpoints.admin.platformModules.byKey(moduleKey), input),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminKeys.platformModules });
            invalidatePublicConfig(queryClient);
        },
    });
}

export function useAdminPlatformEventTypes() {
    return useQuery({
        queryKey: adminKeys.platformEventTypes,
        queryFn: () => api.get<PlatformEventTypeResponseDto[]>(endpoints.admin.platformEventTypes.list),
    });
}

export function useUpdatePlatformEventType() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ eventTypeKey, input }: { eventTypeKey: string; input: PlatformEventTypePatchDto }) =>
            api.patch<PlatformEventTypeResponseDto>(endpoints.admin.platformEventTypes.byKey(eventTypeKey), input),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminKeys.platformEventTypes });
            invalidatePublicConfig(queryClient);
        },
    });
}
