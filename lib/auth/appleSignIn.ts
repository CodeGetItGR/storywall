import type { OAuthProfileName } from '@/lib/api/types';

// What AppleID.auth.signIn() resolves to. `user` is there only on the first
// sign-in with this app: Apple never sends the name again.
export interface AppleSignInResponse {
    authorization: { id_token: string };
    user?: { email?: string; name?: { firstName?: string; lastName?: string } };
}

// The name from a first Apple sign-in, trimmed, or undefined when Apple sent none.
export function appleProfileName(response: AppleSignInResponse): OAuthProfileName | undefined {
    const firstName = response.user?.name?.firstName?.trim() || undefined;
    const lastName = response.user?.name?.lastName?.trim() || undefined;
    if (!firstName && !lastName) return undefined;
    return { firstName, lastName };
}
