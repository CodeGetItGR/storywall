import { designFonts } from '@/lib/designs/fonts';
import type { SavedDesign } from '@/lib/designs/savedDesign';
import { type InvitationDocument, upgradeInvitationDocument } from '@/lib/invitation/document';
import type { PhotoTone } from '@/lib/invitation/photoContrast';
import type { MediaResolver, SlotTones } from '@/lib/invitation/render';
import { type ThemeDesign, themeDesignSchema } from '@/lib/invitation/theme';

// What GET /api/invitation-themes/{slug} sends (guestwall-be InvitationThemePublicDto): an active
// theme's design and the invitation a host starts from.
export type InvitationThemePublicDto = {
    slug: string;
    name: string;
    eventType: string;
    // The theme page's own search title and description, written in Greek in the admin; null when left empty.
    seoTitle?: string | null;
    seoDescription?: string | null;
    // The share image the admin picked; null without one.
    ogImageUrl?: string | null;
    cardColor?: string | null;
    // The theme page's photos, in order. The URL is null when the image is missing; the alt, when left empty.
    productPhotos?: { url: string | null; alt: string | null }[];
    design: unknown;
    document: unknown;
    // Image id to URL for every image the design and document use. The URLs may expire.
    assetUrls: Record<string, string>;
    // The theme's feed version (KAN-280): null without one, absent before guestwall-be KAN-280.
    feedDocument?: unknown;
    // How light the design's page picture is; null without one or until measured, and absent before guestwall-be KAN-278.
    pageTone?: PhotoTone | null;
    // How light each of the design's backgrounds is; absent before the backend measured all three.
    slotTones?: SlotTones | null;
    // What a design made of files is drawn from (KAN-363); null on a painted theme, absent before guestwall-be KAN-365.
    pack?: unknown;
};

export type ThemePreview = {
    document: InvitationDocument;
    theme: ThemeDesign;
    media: MediaResolver;
    pageTone: PhotoTone | null;
    slotTones: SlotTones | null;
    // Set for a design made of files (KAN-363), whose document has no sections of its own.
    design: SavedDesign | null;
};

// The backend's slug rule (InvitationThemeRequestDto).
const THEME_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const THEME_SLUG_MAX = 120;

// designs: a design made of files may answer too (KAN-363); without it, one is not found.
export function invitationThemeEndpoint(slug: string, { designs = false }: { designs?: boolean } = {}): string {
    return `/api/invitation-themes/${encodeURIComponent(slug)}${designs ? '?designs=true' : ''}`;
}

// The theme a preview link names (?theme=<slug>): undefined without one, null when it can't be a slug.
export function previewThemeSlug(params: { theme?: string | string[] }): string | null | undefined {
    const { theme } = params;
    if (theme === undefined) return undefined;
    if (typeof theme !== 'string' || theme.length > THEME_SLUG_MAX || !THEME_SLUG.test(theme)) return null;
    return theme;
}

// Throws when the theme isn't in the format the renderer draws.
export function readThemePreview(dto: InvitationThemePublicDto): ThemePreview {
    const assetUrls = dto.assetUrls ?? {};
    const theme = themeDesignSchema.parse(dto.design);
    const design = dto.pack ? { slug: dto.slug, pack: dto.pack, urls: assetUrls } : null;
    return {
        document: upgradeInvitationDocument(dto.document),
        // An uploaded design names its fonts as people do.
        theme: design ? { ...theme, fonts: designFonts(theme.fonts) } : theme,
        media: (mediaId) => assetUrls[mediaId],
        pageTone: dto.pageTone ?? null,
        slotTones: dto.slotTones ?? null,
        design,
    };
}

// The theme's feed version (KAN-280), or null without one or when it isn't in a format the feed draws: a host's pick
// then borrows the looks from the theme's invitation, as before.
export function readFeedVersion(dto: Pick<InvitationThemePublicDto, 'feedDocument'>): InvitationDocument | null {
    if (dto.feedDocument === null || dto.feedDocument === undefined) return null;
    try {
        return upgradeInvitationDocument(dto.feedDocument);
    } catch {
        return null;
    }
}
