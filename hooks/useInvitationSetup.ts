'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { useFeedEditMode } from '@/hooks/useFeedEditMode';
import { useFeedLayout } from '@/hooks/useFeedLayout';
import type { useFeedMode } from '@/hooks/useFeedMode';
import type { EventDetailResponseDto, EventMemberResponseDto } from '@/lib/api/types';
import { setupConfig } from '@/lib/invitationSetup/config';
import { isSetupRequest, opensByItself, withoutSetupParam } from '@/lib/invitationSetup/opening';
import { canSetUpOwnRole, rememberRolePrompt } from '@/lib/memberRoles';
import { replacePageUrl } from '@/lib/overlayHistory';
import { readPendingFeedTheme } from '@/lib/pendingFeedTheme';

type InvitationSetupInput = {
    event: EventDetailResponseDto;
    editMode: Pick<ReturnType<typeof useFeedEditMode>, 'settled' | 'canEdit' | 'editing'>;
    feedMode: Pick<ReturnType<typeof useFeedMode>, 'available' | 'mode' | 'select'>;
    // The theme picked with the event couldn't be saved here either (KAN-345).
    themeFailed: boolean;
    member: EventMemberResponseDto | null;
};

// Whether the setup wizard is open on the feed. It opens by itself once, on a new event nobody has set up, and from the
// Overview's link (?setup=1). Always over the Invitation, which is what it fills in.
// quiet: the feed's own questions (the switch's tip, the partner's) wait for the next visit, from before the wizard opens until
// the host leaves the page, so nothing pops up the moment it closes.
export function useInvitationSetup({ event, editMode, feedMode, themeFailed, member }: InvitationSetupInput) {
    const { settled, canEdit, editing } = editMode;
    const { available, mode, select } = feedMode;
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const requested = isSetupRequest(searchParams);
    const linked = requested && settled && canEdit && setupConfig(event.eventType) !== null;
    // The page's own query, so no extra request.
    const { themeSlug } = useFeedLayout(event, { enabled: canEdit });
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);
    const [seen, setSeen] = useState(false);
    // Once in a visit: closed is closed.
    const opened = useRef(false);

    const start = useCallback(() => {
        opened.current = true;
        if (available && mode !== 'invitation') select('invitation');
        setOpen(true);
        setSeen(true);
    }, [available, mode, select]);
    const close = useCallback(() => setOpen(false), []);

    useEffect(() => {
        if (opened.current || requested || pending || !settled || !canEdit || editing || !opensByItself(event)) return;
        // The picked theme is tried again on this same visit: the wizard starts from the invitation it ends with.
        const theme = readPendingFeedTheme(event.id);
        if (theme && theme !== themeSlug && !themeFailed) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Opens once, when the role, the layout and this device's mark are known.
        start();
    }, [canEdit, editing, event, pending, requested, settled, start, themeFailed, themeSlug]);

    // The link: dropped from the address first, so Back never opens it again (as useFeedEditTrigger).
    useEffect(() => {
        if (!requested || !settled) return;
        replacePageUrl(withoutSetupParam(pathname, searchParams.toString()));
        // eslint-disable-next-line react-hooks/set-state-in-effect -- The param is read once; the wizard opens after it leaves the URL.
        if (linked) setPending(true);
    }, [linked, pathname, requested, searchParams, settled]);

    useEffect(() => {
        if (!pending || requested) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Opens only once the param is gone.
        setPending(false);
        start();
    }, [pending, requested, start]);

    // The wizard asks for the host's role, so this device has asked: the role pop-up doesn't follow it. Marked as soon as the
    // wizard is on its way, before that pop-up could open.
    const coming = open || pending || linked;
    const askedMemberId = coming && member && canSetUpOwnRole(event, member) ? member.id : null;
    useEffect(() => {
        if (askedMemberId) rememberRolePrompt(askedMemberId);
    }, [askedMemberId]);

    const mayOpen = !settled || (canEdit && opensByItself(event));
    return { open, close, quiet: seen || coming || mayOpen };
}
