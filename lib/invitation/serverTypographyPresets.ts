import { endpoints } from '@/lib/api/endpoints';
import { serverPublicCachedGet } from '@/lib/api/serverFetch';
import { hostTypographyPreset, themeWithHostTypography } from '@/lib/invitation/hostTypography';
import type { PublishedInvitation } from '@/lib/invitation/publishedInvitation';
import type { TypographyPresetOption } from '@/lib/invitation/themeEditing';

const REVALIDATE_SECONDS = 300;

// Server-only: the font pairings offered for an event type, hidden ones left out. The same for every visitor,
// so cached. On failure the invitation keeps its theme's fonts; the page still works.
export async function fetchTypographyPresets(eventType: string): Promise<TypographyPresetOption[]> {
    try {
        return await serverPublicCachedGet<TypographyPresetOption[]>(endpoints.invitationTypographyPresets(eventType), REVALIDATE_SECONDS);
    } catch {
        return [];
    }
}

// The published invitation in the font pairing its host picked (KAN-338), if that pairing is still offered.
export async function withHostTypography(invitation: PublishedInvitation): Promise<PublishedInvitation> {
    if (!invitation.document.overrides.typographyPresetId || !invitation.eventType) return invitation;
    const preset = hostTypographyPreset(invitation.document, await fetchTypographyPresets(invitation.eventType));
    return preset ? { ...invitation, theme: themeWithHostTypography(invitation.theme, preset) } : invitation;
}
