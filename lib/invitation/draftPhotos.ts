import { ERROR_CODES, getErrorCode } from '@/lib/api/errors';
import type { InvitationDocument } from '@/lib/invitation/document';

// How many different photos of the host's own an unpaid event's invitation may use. The server refuses the save past it
// (5233), so it is checked before a photo is sent. A paid event has no such limit.
export const DRAFT_PHOTO_LIMIT = 15;

// A photo that would take an unpaid event's invitation past its limit, not sent.
export class DraftPhotoLimitError extends Error {}

// The limit reached, whether found here or by the server.
export function isDraftPhotoLimit(error: unknown): boolean {
    return error instanceof DraftPhotoLimitError || getErrorCode(error) === ERROR_CODES.FEED_LAYOUT_DRAFT_PHOTO_LIMIT;
}

// The host's uploads an invitation uses, each once, hidden sections' too. A copied theme design's own images have ids like
// theirs, so they are told apart by the theme's list; an event photo or a theme asset has another source.
export function uploadedPhotoIds(document: InvitationDocument, themeImageIds: ReadonlySet<string>): Set<string> {
    const found = new Set<string>();
    const visit = (value: unknown) => {
        if (Array.isArray(value)) value.forEach(visit);
        else if (value && typeof value === 'object') {
            const { source, mediaId } = value as { source?: unknown; mediaId?: unknown };
            if (source === 'media' && typeof mediaId === 'string' && !themeImageIds.has(mediaId)) found.add(mediaId);
            Object.values(value).forEach(visit);
        }
    };
    visit(document);
    return found;
}

// Whether a change keeps to the limit. An invitation already over it may keep its number or lower it.
export function fitsUnpaidEvent(before: ReadonlySet<string>, after: ReadonlySet<string>): boolean {
    return after.size <= Math.max(DRAFT_PHOTO_LIMIT, before.size);
}
