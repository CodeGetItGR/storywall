import { ERROR_CODES, getErrorCode } from '@/lib/api/errors';

// The server refuses something of an invitation without an event for a reason with words of its own (ApiErrors).
const REFUSALS = {
    [ERROR_CODES.INVITATION_TRIAL_LIMIT]: 'invitationTrialLimit',
    [ERROR_CODES.INVITATION_TRIALS_OFF]: 'invitationTrialsOff',
    [ERROR_CODES.INVITATION_TRIAL_UPLOADS_PAUSED]: 'invitationTrialUploadsPaused',
    [ERROR_CODES.INVITATION_TRIAL_PLAN_CHOSEN]: 'invitationTrialPlanChosen',
} as const;

export type TrialRefusal = (typeof REFUSALS)[keyof typeof REFUSALS];

const KEYS: readonly string[] = Object.values(REFUSALS);

// The key of its text; null for any other error.
export function trialRefusal(error: unknown): TrialRefusal | null {
    return (REFUSALS as Record<string, TrialRefusal>)[String(getErrorCode(error))] ?? null;
}

export function isTrialRefusalKey(key: string): key is TrialRefusal {
    return KEYS.includes(key);
}
