import { useEvent } from '@/hooks/useEvent';
import { useModuleReadable } from '@/hooks/useModuleReadable';
import type { ModuleKeyConvention } from '@/lib/api/types';
import { canSetUpModule, isDraftWithInvitation } from '@/lib/draftInvitation';

// useModuleReadable, and on an unpaid invitation also what its host can set up already. For what the invitation is made
// of (its schedule and gift account); everything else keeps useModuleReadable, closed until the event is paid.
export function useModuleReadableForSetup(eventId: string | null, moduleKey: ModuleKeyConvention): boolean {
    const { data: event } = useEvent(eventId);
    const readable = useModuleReadable(eventId, moduleKey);
    return readable || (isDraftWithInvitation(event) && canSetUpModule(event?.modules, moduleKey));
}
