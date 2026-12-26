'use client';

import { useCallback, useState } from 'react';

import { useAppConfig } from '@/hooks/useAppConfig';
import { useSetMemberRole } from '@/hooks/useMemberRoleMutations';
import { useRoleErrorMessage } from '@/hooks/useRoleErrorMessage';
import type { EventMemberResponseDto, MemberRoleOptionsDto } from '@/lib/api/types';
import {
    buildRoleRequest,
    canSaveDraft,
    DEFAULT_CUSTOM_ROLE_MAX,
    draftFromMember,
    OTHER_CHOICE,
    roleErrorKind,
    type RolePickerDraft,
    roleValueFromRequest,
} from '@/lib/memberRoles';

// The host the wizard asks, and what they can pick. options: null when it couldn't be loaded; isLoading while it is tried again.
export type SetupRoleInput = { member: EventMemberResponseDto; options: MemberRoleOptionsDto | null; isLoading: boolean; reload: () => void };

type SavedRole = Pick<EventMemberResponseDto, 'relationshipRole' | 'customRelationshipRole'>;

const NO_ROLE: SavedRole = { relationshipRole: null, customRelationshipRole: null };

type SetupRoleOptions = { eventId: string; input: SetupRoleInput | null; isBusy: () => boolean; onChange: () => void };

// The setup wizard's role step: what the host picked, beside what is saved.
export function useInvitationSetupRole({ eventId, input, isBusy, onChange }: SetupRoleOptions) {
    const { mutateAsync: putRole } = useSetMemberRole(eventId);
    const toMessage = useRoleErrorMessage();
    const { data: config } = useAppConfig();
    const maxLength = config?.contentLimits?.memberCustomRelationshipRoleMaxLength ?? DEFAULT_CUSTOM_ROLE_MAX;
    const [saved, setSaved] = useState<SavedRole>(input?.member ?? NO_ROLE);
    const [picked, setPicked] = useState<RolePickerDraft>(() => draftFromMember(saved));
    // The server said so while saving.
    const [lockedNow, setLockedNow] = useState(false);

    // The question may stop applying while the wizard is open; its step stays, as it was.
    const [asked, setAsked] = useState(input);
    if (input && input !== asked) setAsked(input);

    const options = asked?.options ?? null;
    const memberId = asked?.member.id ?? null;
    const customLocked = lockedNow || Boolean(options?.customLocked);
    const canWrite = Boolean(options?.allowCustom) && !customLocked;
    // A role that has gone from the list doesn't count as picked.
    const listed = picked.choice === OTHER_CHOICE ? canWrite : Boolean(options?.roles.some(({ roleKey }) => roleKey === picked.choice));
    const choice = listed ? picked.choice : null;
    const { customText } = picked;
    const request = canSaveDraft({ choice, customText }, saved, maxLength) ? buildRoleRequest({ choice, customText }) : null;

    const pick = useCallback(
        (next: string) => {
            if (isBusy()) return;
            onChange();
            setPicked((current) => ({ ...current, choice: next }));
        },
        [isBusy, onChange],
    );
    const type = useCallback(
        (text: string) => {
            if (isBusy()) return;
            onChange();
            setPicked((current) => ({ ...current, customText: text }));
        },
        [isBusy, onChange],
    );
    const restore = useCallback(() => setPicked(draftFromMember(saved)), [saved]);

    // Nothing new picked, or own words left empty: back to what is saved, and on to the next step.
    const save = useCallback(async () => {
        if (!memberId || !request) {
            restore();
            return;
        }
        try {
            await putRole({ memberId, request });
        } catch (cause) {
            const kind = roleErrorKind(cause);
            if (kind === 'locked') setLockedNow(true);
            // Nobody can set it here any more, so there is nothing to stay for.
            if (kind === 'featured' || kind === 'moduleOff') {
                restore();
                return;
            }
            throw cause;
        }
        const { roleKey, customRole } = roleValueFromRequest(request);
        setSaved({ relationshipRole: roleKey, customRelationshipRole: customRole });
    }, [memberId, putRole, request, restore]);

    // null for own words that were locked: the step's note says it.
    const describe = useCallback(
        (cause: unknown) => toMessage(cause, { maxLength, option: options?.roles.find(({ roleKey }) => roleKey === choice) ?? null }),
        [choice, maxLength, options, toMessage],
    );

    return {
        options,
        // Only a host who was shown the roles counts as asked.
        askedMemberId: options ? memberId : null,
        isLoading: input?.isLoading ?? false,
        reload: asked?.reload,
        savedKey: saved.relationshipRole,
        choice,
        customText,
        customLocked,
        maxLength,
        dirty: request !== null,
        pick,
        type,
        restore,
        save,
        describe,
    };
}
