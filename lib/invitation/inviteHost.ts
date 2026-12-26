// A published invitation's link: guests open it on the main site, at <site>/save-my-date/i/<slug> (KAN-335).

// The page that draws a published invitation.
export const PUBLISHED_INVITATION_PATH_PREFIX = '/save-my-date/i';

// The backend's slug rule: 3 to 60 lowercase letters or digits, single hyphens between them.
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SLUG_MIN_LENGTH = 3;
const SLUG_MAX_LENGTH = 60;

export function isInvitationSlug(value: string): boolean {
    return value.length >= SLUG_MIN_LENGTH && value.length <= SLUG_MAX_LENGTH && SLUG_PATTERN.test(value);
}

export function publishedInvitationPath(slug: string): string {
    return `${PUBLISHED_INVITATION_PATH_PREFIX}/${slug}`;
}

// The invitation's link preview picture. `version` (the latest publish) changes the link when the host
// republishes, so messaging apps that keep a picture by its link fetch the new one.
export function publishedInvitationShareImagePath(slug: string, version?: string): string {
    const path = `${publishedInvitationPath(slug)}/share-image`;
    const stamp = version ? Date.parse(version) : Number.NaN;
    return Number.isNaN(stamp) ? path : `${path}?v=${stamp.toString(36)}`;
}
