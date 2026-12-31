// The addresses of designing without an event: /try?design={slug} starts one and /try/{id} opens it.
export const TRY_DESIGN_PATH = '/try';
export const TRY_DESIGN_PARAM = 'design';

const TRIAL_PATH = /^\/try\/([^/]+)(?=\/|$)/;

export function isTryDesignPath(pathname: string): boolean {
    return pathname === TRY_DESIGN_PATH || TRIAL_PATH.test(pathname);
}

export function trialIdOfPath(pathname: string): string | null {
    return TRIAL_PATH.exec(pathname)?.[1] ?? null;
}

// The id of an invitation is a private address. A page started on /try has it in its address but not in the router's
// params, so the tools that name a page by those hide it with this.
export function hideTrialId(pathname: string, placeholder: string): string {
    return pathname.replace(TRIAL_PATH, `${TRY_DESIGN_PATH}/${placeholder}`);
}
