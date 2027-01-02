import { isNotFoundError, isRsvpNotAttendingError, isSessionRsvpNotEnabledError } from '@/lib/api/errors';

// Waits for every session answer. A session the host closed in the meantime fails with 5086, a deleted one with 404, and
// 5087 means the RSVP was declined elsewhere: expected races, not failures, so they pass (the mutation refetches what is
// stale). Anything else is thrown, so the guest stays on the form instead of quietly losing an answer.
export async function settleSessionAnswers(sends: Promise<unknown>[]): Promise<void> {
    const results = await Promise.allSettled(sends);
    const unexpected = results.find(
        (result): result is PromiseRejectedResult =>
            result.status === 'rejected' &&
            !isSessionRsvpNotEnabledError(result.reason) &&
            !isRsvpNotAttendingError(result.reason) &&
            !isNotFoundError(result.reason),
    );
    if (unexpected) throw unexpected.reason;
}
