'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type SubmitEvent, useState } from 'react';

import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import { ERROR_CODES, getErrorCode } from '@/lib/api/errors';
import type { GuestVoteRequestDto, GuestVoteResultDto, GuestVoteViewDto, HeOrSheValue } from '@/lib/api/types';
import { guestVoteKey, guestVoteKeys, type GuestVoteSource, saveGuestVoteKey, VOTE_TOKEN_HEADER } from '@/lib/guestVote';
import { msUntilClose } from '@/lib/heOrShe';
import { RSVP_HONEYPOT_FIELD, RSVP_MAX_NAME } from '@/lib/invitation/rsvp';
import { LIVE_CONTENT_STALE_TIME } from '@/lib/queryClient';

// setTimeout overflows past ~24.8 days.
const MAX_TIMER_MS = 2_147_483_647;
// The closing time has passed here but not on the server yet.
const LATE_CLOSE_RETRY_MS = 30_000;

// "Closed" is worked out by the server on read, so an open page reads again once the closing time passes.
function untilClosed(view: GuestVoteViewDto | undefined): number | false {
    const wait = view?.status === 'OPEN' ? msUntilClose(view.closesAt) : null;
    if (wait === null || wait > MAX_TIMER_MS - 1000) return false;
    return wait === 0 ? LATE_CLOSE_RETRY_MS : wait + 1000;
}

function keyHeader(eventId: string): RequestInit {
    const key = guestVoteKey(eventId);
    return { headers: key ? { [VOTE_TOKEN_HEADER]: key } : {} };
}

// A guest's vote from the invitation's link: one tap on Boy or Girl, then the name. The browser keeps the key it is
// given, so voting again changes the vote. The page can't read this ahead on the server: only the browser has the key.
export function useGuestVote({ token, eventId }: GuestVoteSource) {
    const queryClient = useQueryClient();
    const queryKey = guestVoteKeys.view(token);
    const path = endpoints.publicFeed.heOrShe(token);
    const { data: view } = useQuery({
        queryKey,
        queryFn: () => api.publicGet<GuestVoteViewDto>(path, keyHeader(eventId)),
        retry: false,
        staleTime: LIVE_CONTENT_STALE_TIME,
        refetchInterval: (query) => untilClosed(query.state.data),
    });
    const send = useMutation({
        mutationFn: (vote: GuestVoteRequestDto) => api.publicPut<GuestVoteResultDto>(path, vote, keyHeader(eventId)),
        onSuccess: async ({ voteToken, ...saved }) => {
            if (voteToken) saveGuestVoteKey(eventId, voteToken);
            // A read already on its way knows nothing of this vote.
            await queryClient.cancelQueries({ queryKey });
            queryClient.setQueryData<GuestVoteViewDto>(queryKey, saved);
        },
        onError: (error) => {
            if (getErrorCode(error) === ERROR_CODES.QUIZ_CLOSED) void queryClient.invalidateQueries({ queryKey });
        },
    });

    // Tapped, and waiting for the name.
    const [picked, setPicked] = useState<HeOrSheValue | null>(null);
    // Kept while the page is open, so a changed vote doesn't ask for it again.
    const [name, setName] = useState('');
    const [nameMissing, setNameMissing] = useState(false);

    function pick(value: HeOrSheValue) {
        setPicked(value === view?.myGuess ? null : value);
        setNameMissing(false);
        send.reset();
    }

    async function submit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!picked || send.isPending) return;
        const form = new FormData(event.currentTarget);
        const typed = String(form.get('guestName') ?? '')
            .trim()
            .slice(0, RSVP_MAX_NAME);
        setNameMissing(!typed);
        if (!typed) return;
        setName(typed);
        try {
            await send.mutateAsync({ name: typed, guess: picked, website: String(form.get(RSVP_HONEYPOT_FIELD) ?? '') });
            setPicked(null);
        } catch {
            // send.error shows on the card
        }
    }

    const closesTime = view?.status === 'OPEN' && view.closesAt ? Date.parse(view.closesAt) : Number.NaN;

    return {
        // Undefined while it loads, and where the server takes no votes from the link.
        view,
        closesTime: Number.isNaN(closesTime) ? null : closesTime,
        picked,
        pick,
        name,
        nameMissing,
        submit,
        isSending: send.isPending,
        error: send.error,
    };
}
