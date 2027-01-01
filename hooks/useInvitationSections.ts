import { useAppConfig } from '@/hooks/useAppConfig';
import type { OfferedSections } from '@/lib/feedAddList';

// The sections an event type's invitation can have, as an admin picked them. null while the settings load, and on a
// server that doesn't say: lib/feedAddList's own lists stand in.
export function useInvitationSections(eventType: string): OfferedSections {
    const { data } = useAppConfig();
    return data?.eventTypes.find((type) => type.eventTypeKey === eventType)?.invitationSections ?? null;
}
