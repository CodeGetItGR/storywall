import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api/client';
import { clearCreateEventWizardDraft } from '@/lib/createEventWizardDraft';
import { invitationTrials } from '@/lib/invitationTrial/api';
import { forgetTrialKey } from '@/lib/invitationTrial/keys';
import { unfinishedInvitationKeys } from '@/lib/invitationTrial/queryKeys';
import type { InvitationTrialSummaryDto } from '@/lib/invitationTrial/types';

// The account's designs that aren't events yet. enabled: designing without an account is released.
export function useUnfinishedInvitations(enabled: boolean): InvitationTrialSummaryDto[] {
    const { isAuthenticated } = useAuth();
    const list = useQuery({
        queryKey: unfinishedInvitationKeys.list,
        queryFn: invitationTrials.list,
        enabled: enabled && isAuthenticated,
        // The editor keeps its own copy, so coming back from it asks again.
        refetchOnMount: 'always',
    });
    return (enabled && list.data) || [];
}

const isGone = (error: unknown) => error instanceof ApiError && error.status === 404;

async function removeInvitation(id: string): Promise<void> {
    try {
        await invitationTrials.remove(id);
    } catch (error) {
        // Deleted on another device already.
        if (!isGone(error)) throw error;
    }
}

// Delete, which asks first.
export function useDeleteUnfinishedInvitation() {
    const queryClient = useQueryClient();
    const toErrorMessage = useApiErrorMessage();
    const [asked, setAsked] = useState<string | null>(null);
    const { mutate, reset, isPending, error } = useMutation({
        mutationFn: removeInvitation,
        onSuccess: (_, id) => {
            forgetTrialKey(id);
            clearCreateEventWizardDraft(id);
            queryClient.setQueryData<InvitationTrialSummaryDto[]>(unfinishedInvitationKeys.list, (list) => list?.filter((entry) => entry.id !== id));
            setAsked(null);
        },
    });

    const ask = useCallback(
        (id: string) => {
            reset();
            setAsked(id);
        },
        [reset],
    );
    const cancel = useCallback(() => setAsked(null), []);
    const confirm = useCallback(() => {
        if (asked) mutate(asked);
    }, [asked, mutate]);

    return { isAsking: asked !== null, isDeleting: isPending, error: error ? toErrorMessage(error) : null, ask, cancel, confirm };
}
