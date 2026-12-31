import { pushPageEntry } from '@/lib/overlayHistory';

// Asked with the address wanted. False: stay for now, the guard has asked the admin.
type LeaveGuard = (hash: string) => boolean;

let leaveGuard: LeaveGuard | null = null;

export function setLeaveGuard(guard: LeaveGuard): () => void {
    leaveGuard = guard;
    return () => {
        if (leaveGuard === guard) leaveGuard = null;
    };
}

// Opens a section of the console. Each one is its own Back step; choosing the one already shown adds no entry, so Back
// never lands on the same view twice. False when unsaved changes keep the admin where they are.
export function goToAdminHash(hash: string): boolean {
    if (hash !== window.location.hash) {
        if (leaveGuard && !leaveGuard(hash)) return false;
        pushPageEntry(hash);
    }
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return true;
}
