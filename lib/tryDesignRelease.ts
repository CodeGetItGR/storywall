import { showsNewLanding } from '@/lib/newLandingRelease';

// Trying a design without an account opens with the new landing pages, whose buttons lead to it.
export function showsTryDesign(env?: Parameters<typeof showsNewLanding>[0]): boolean {
    return showsNewLanding(env);
}
