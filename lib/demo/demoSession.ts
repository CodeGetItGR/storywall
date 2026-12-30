import type { DemoSnapshotDto, EventUsageResponseDto, FeedLayoutDto, PlanTierResponseDto, QrCardTemplateDto, WishbookBookDto } from '@/lib/api/types';
import { createDemoDb, type DemoDb } from '@/lib/demo/demoDb';
import type { TypographyPresetOption } from '@/lib/invitation/themeEditing';
import type { InvitationFontDto } from '@/lib/invitation/uploadedFonts';

// One visitor's demo of one event type. The visitor is the event's primary host.
export interface DemoSession {
    eventTypeKey: string;
    eventId: string;
    viewerUserId: string;
    viewerMemberId: string;
    usage: EventUsageResponseDto;
    // The plan of usage.planTier, from /api/config → planTiers[]. Null when the config has no such plan.
    plan: PlanTierResponseDto | null;
    // Its display name. Falls back to the code.
    planTierName: string;
    // The event's QR card designs. Empty when it has none, or when the backend doesn't send them yet.
    qrCardTemplates: QrCardTemplateDto[];
    // The event's own keepsake book, or null when it has none: what the demo's book panel hands out.
    wishbookBook: WishbookBookDto | null;
    // The designed invitation, or null when the event has none or the backend doesn't send it yet.
    feedLayout: FeedLayoutDto | null;
    // What the invitation is drawn with. Empty without one.
    invitationFonts: InvitationFontDto[];
    typographyPresets: TypographyPresetOption[];
    db: DemoDb;
}

// `snapshot` must already be rebased (see snapshotRebase.ts); `contentVersion` is taken before that.
export function createDemoSession(
    eventTypeKey: string,
    snapshot: DemoSnapshotDto,
    contentVersion: string,
    plan: PlanTierResponseDto | null,
): DemoSession {
    return {
        eventTypeKey,
        eventId: snapshot.event.id,
        viewerUserId: snapshot.viewerUserId,
        viewerMemberId: snapshot.viewerMemberId,
        usage: snapshot.usage,
        plan,
        planTierName: plan?.name ?? snapshot.usage.planTier,
        qrCardTemplates: snapshot.qrCardTemplates ?? [],
        wishbookBook: snapshot.wishbookBook ?? null,
        feedLayout: snapshot.feedLayout ?? null,
        invitationFonts: snapshot.invitationFonts ?? [],
        typographyPresets: snapshot.typographyPresets ?? [],
        db: createDemoDb(eventTypeKey, snapshot, contentVersion),
    };
}

// The book's download link and the invitation's pictures are presigned like the media URLs, so they are
// swapped with them when the snapshot is fetched again. The QR cards' artwork is served from our own origin and never expires.
export function swapSnapshotLinks(session: DemoSession, snapshot: DemoSnapshotDto): void {
    session.wishbookBook = snapshot.wishbookBook ?? null;
    session.feedLayout = snapshot.feedLayout ?? null;
}
