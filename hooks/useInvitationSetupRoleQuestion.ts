'use client';

import { useCallback } from 'react';

import type { SetupRoleInput } from '@/hooks/useInvitationSetupRole';
import { useMemberRoleOptions } from '@/hooks/useMemberRoleOptions';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { canEditOwnRole, roleErrorKind } from '@/lib/memberRoles';
import { useActiveMember } from '@/providers/EventProvider';

// Whether the setup wizard asks for the host's role: they can set one, and the event has any to pick or lets them write their
// own. When the roles couldn't be loaded it still asks, and the step offers to try again.
export function useInvitationSetupRoleQuestion(event: EventDetailResponseDto): { isLoading: boolean; role: SetupRoleInput | null } {
    const member = useActiveMember();
    const canSet = canEditOwnRole(event, member);
    const { data, error, isLoading, refetch } = useMemberRoleOptions(event.id, canSet);
    const reload = useCallback(() => void refetch(), [refetch]);
    if (isLoading) return { isLoading, role: null };

    const hasChoice = data ? data.roles.length > 0 || (data.allowCustom && !data.customLocked) : roleErrorKind(error) !== 'moduleOff';
    return { isLoading, role: canSet && member && hasChoice ? { member, options: data ?? null, reload } : null };
}
