import { showsUnreleasedPages } from '@/lib/unreleasedPages';

// The new home, invitation, Social Feed and QR pages. While this is false they show everywhere but the
// production site; there the old home stays and the new addresses 404 and stay out of the sitemap.
export const NEW_LANDING_LAUNCHED = false;

export function showsNewLanding(env?: Parameters<typeof showsUnreleasedPages>[0]): boolean {
    return showsUnreleasedPages(env, NEW_LANDING_LAUNCHED);
}
