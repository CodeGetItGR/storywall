import type { MediaArchiveVariant } from '@/lib/api/types';

// Here, not in the hook, so a server page can seed them.
export const galleryArchiveKeys = {
    manifest: (eventId: string, variant: MediaArchiveVariant) => ['events', eventId, 'media', 'archive', variant] as const,
    summary: (eventId: string) => ['events', eventId, 'media', 'summary'] as const,
};
