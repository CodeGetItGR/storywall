'use client';

import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { fetchInvitationTheme } from '@/hooks/useInvitationThemeCards';
import { planTiersByEventTypeKeys } from '@/hooks/usePlanTiersForEventType';
import { api, ApiError } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { EventTypeConvention, PlanTierResponseDto } from '@/lib/api/types';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';
import { type InvitationThemePublicDto, readThemePreview } from '@/lib/invitation/themePreview';
import { forgetTrialKey } from '@/lib/invitationTrial/keys';
import { openTrial, type TrialVisit } from '@/lib/invitationTrial/openTrial';
import { trialPlans } from '@/lib/invitationTrial/plans';
import { STARTED_TRIAL_MODULES, trialModules } from '@/lib/invitationTrial/standInEvent';
import type { TrialStart } from '@/lib/invitationTrial/trialStart';
import type { TrialLost } from '@/lib/invitationTrial/workingCopy';
import { publicAssignablePlans } from '@/lib/planTiers';
import { routes } from '@/lib/routes';

type Opened =
    | { state: 'ready'; start: TrialStart }
    // signedIn: who it couldn't be opened for.
    | { state: 'gone'; signedIn: boolean }
    // The design isn't there any more, or the address names none.
    | { state: 'missing' }
    | { state: 'failed' }
    | { state: 'published'; eventId: string };

// The page's own prefetch counts as fresh.
const STALE_MS = 60_000;

// null for a design that is hidden, unknown, or not in a format the feed draws.
async function loadTheme(queryClient: QueryClient, slug: string): Promise<InvitationThemePublicDto | null> {
    let theme: InvitationThemePublicDto;
    try {
        theme = await queryClient.fetchQuery({
            queryKey: invitationThemeKeys.publicTheme(slug),
            queryFn: () => fetchInvitationTheme(slug),
            staleTime: STALE_MS,
        });
    } catch (error) {
        if (error instanceof ApiError && [400, 404].includes(error.status)) return null;
        throw error;
    }
    try {
        readThemePreview(theme);
        return theme;
    } catch {
        return null;
    }
}

async function loadPlans(queryClient: QueryClient, eventType: EventTypeConvention): Promise<PlanTierResponseDto[]> {
    const plans = await queryClient.fetchQuery({
        queryKey: planTiersByEventTypeKeys.all(eventType),
        queryFn: () => api.get<PlanTierResponseDto[]>(endpoints.planTiers.byEventType(eventType)),
        staleTime: STALE_MS,
    });
    return trialPlans(publicAssignablePlans(plans, 'EVENT'));
}

async function open(queryClient: QueryClient, visit: TrialVisit, signedIn: boolean): Promise<Opened> {
    const found = await openTrial({ ...visit, signedIn });
    if (found.kind === 'gone') return { state: 'gone', signedIn };
    if (found.kind === 'missing') return { state: 'missing' };
    if (found.kind === 'published') return { state: 'published', eventId: found.eventId };
    const theme = found.kind === 'new' ? await loadTheme(queryClient, found.design) : null;
    if (found.kind === 'new' && !theme) return { state: 'missing' };
    const from = found.kind === 'stored' ? { stored: found.dto } : { theme: theme! };
    const eventType = found.kind === 'stored' ? found.dto.eventType : (theme!.eventType as EventTypeConvention);
    const plans = await loadPlans(queryClient, eventType);
    const modules = trialModules(plans);
    // Nothing to publish it with: it isn't started. One that already is stays whole.
    if (modules.length === 0 && found.kind === 'new') return { state: 'missing' };
    return { state: 'ready', start: { eventType, modules: modules.length > 0 ? modules : [...STARTED_TRIAL_MODULES], plans, from } };
}

// Opens what the address names, once. Signing in on the page opens nothing again: the screens keep what they have.
// isPublishing: the wizard is open over it.
export function useTrialOpening({ id, design, isPublishing }: TrialVisit & { isPublishing: boolean }) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const { isAuthenticated, isBootstrapping } = useAuth();
    // null while loading. round: the screens start over with each.
    const [{ opened, round }, setOpening] = useState<{ opened: Opened | null; round: number }>({ opened: null, round: 0 });
    const settle = useCallback((next: Opened | null) => setOpening((now) => ({ opened: next, round: now.round + (next ? 0 : 1) })), []);

    // Signing in may open what this browser alone couldn't.
    if (opened?.state === 'gone' && !opened.signedIn && isAuthenticated) settle(null);

    useEffect(() => {
        if (opened || isBootstrapping) return;
        let left = false;
        open(queryClient, { id, design }, isAuthenticated).then(
            (next) => !left && settle(next),
            () => !left && settle({ state: 'failed' }),
        );
        return () => {
            left = true;
        };
    }, [design, id, isAuthenticated, isBootstrapping, opened, queryClient, settle]);

    // It became an event: its host goes on there, from any tab, or first pays for it in the wizard.
    const eventId = opened?.state === 'published' ? opened.eventId : null;
    useEffect(() => {
        if (!eventId) return;
        if (id) forgetTrialKey(id);
        if (isPublishing) return;
        router.replace(routes.events.feed(eventId, { view: 'invitation' }));
    }, [eventId, id, isPublishing, router]);

    const reload = useCallback(async () => settle(null), [settle]);
    const lose = useCallback(
        (lost: TrialLost) => settle(lost === 'gone' ? { state: 'gone', signedIn: isAuthenticated } : { state: 'published', eventId: lost.eventId }),
        [isAuthenticated, settle],
    );

    return { opened, round, reload, lose };
}
