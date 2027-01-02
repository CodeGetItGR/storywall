// The event the host's editor reads while there is none (standInEvent). Its id names no event: it has no pages to open and
// nothing on the server to read or write.
export const TRIAL_EVENT_ID = 'invitation-trial';

export function isTrialEvent(eventId: string | null | undefined): boolean {
    return eventId === TRIAL_EVENT_ID;
}
