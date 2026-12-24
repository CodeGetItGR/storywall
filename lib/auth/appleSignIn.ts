import type { OAuthProfileName } from '@/lib/api/types';

// What AppleID.auth.signIn() resolves to. `user` is there only on the first
// sign-in with this app: Apple never sends the name again.
export interface AppleSignInResponse {
    authorization: { id_token: string };
    user?: { email?: string; name?: { firstName?: string; lastName?: string } };
}

// Spring refuses the whole sign-in when a name is longer than this.
const NAME_MAX_LENGTH = 100;

const cleanName = (name?: string) => name?.trim().slice(0, NAME_MAX_LENGTH).trim() || undefined;

// The name from a first Apple sign-in, trimmed, or undefined when Apple sent none.
export function appleProfileName(response: AppleSignInResponse): OAuthProfileName | undefined {
    const firstName = cleanName(response.user?.name?.firstName);
    const lastName = cleanName(response.user?.name?.lastName);
    if (!firstName && !lastName) return undefined;
    return { firstName, lastName };
}
