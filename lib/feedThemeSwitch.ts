import type { FeedLayoutSaveRequestDto } from '@/lib/api/types';
import type { FeedLayoutView } from '@/lib/feedLayout';
import { planFeedThemeSwitch, planFeedWallSwitch } from '@/lib/feedThemes';
import type { InvitationDocument } from '@/lib/invitation/document';
import { isStaleRevision } from '@/lib/invitation/drafts';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { type InvitationThemePublicDto, readFeedVersion, readThemePreview } from '@/lib/invitation/themePreview';
import { themeImageIds } from '@/lib/invitation/themeSwitch';

export type FeedLayoutState = Pick<FeedLayoutView, 'document' | 'revision' | 'themeSlug'> & Partial<Pick<FeedLayoutView, 'design'>>;

// Puts a layout on the picked theme.
export type ThemePlan = (current: InvitationDocument, oldThemeImageIds: ReadonlySet<string>) => InvitationDocument;

// How a picked theme takes over a layout. Throws when this version of the app can't draw it. What a design made of files
// takes (KAN-363) loads only when one is picked, so the plan is made before the layout is read.
export async function themePlan(dto: InvitationThemePublicDto, eventType: string): Promise<ThemePlan> {
    const preview = readThemePreview(dto);
    if (!preview.design) {
        const target = { ...preview, imageIds: themeImageIds(dto.assetUrls), feedDocument: readFeedVersion(dto) };
        return (current, oldIds) => planFeedThemeSwitch(current, target, oldIds);
    }
    const [{ designPackSchema }, { planDesignSwitch }] = await Promise.all([import('@/lib/designs/format'), import('@/lib/designs/switchToDesign')]);
    const target = { pack: designPackSchema.parse(preview.design.pack), themeId: preview.document.themeId, eventType };
    return (current, oldIds) => planDesignSwitch(current, target, oldIds);
}

// What a switch needs from its caller: the themes' public answers, the save, a fresh read of the layout, and the
// event's wall look for a move back.
export type FeedThemeSwitchDeps = {
    loadTheme: (slug: string) => Promise<InvitationThemePublicDto>;
    save: (request: FeedLayoutSaveRequestDto) => Promise<unknown>;
    freshLayout: () => Promise<FeedLayoutState>;
    wall: ThemeDesign;
    eventType: string;
};

// The layout moved onto a Save my date theme (a slug) or back to the wall theme (null).
export async function planFeedLayoutSwitch(layout: FeedLayoutState, slug: string | null, deps: FeedThemeSwitchDeps): Promise<InvitationDocument> {
    // The old theme's images must not stay behind; a theme that no longer loads leaves none to strip.
    const oldIds = layout.themeSlug
        ? await deps.loadTheme(layout.themeSlug).then(
              (theme) => themeImageIds(theme.assetUrls),
              () => new Set<string>(),
          )
        : new Set<string>();
    if (slug === null) return planFeedWallSwitch(layout.document, deps.wall, deps.eventType, oldIds);
    const plan = await themePlan(await deps.loadTheme(slug), deps.eventType);
    return plan(layout.document, oldIds);
}

// Plans and saves the switch. A save another tab made first is read and the switch made again on top of it, once;
// any other refusal is thrown.
export async function saveFeedLayoutSwitch(current: FeedLayoutState, slug: string | null, deps: FeedThemeSwitchDeps): Promise<void> {
    let layout = current;
    for (let attempt = 0; ; attempt++) {
        const document = await planFeedLayoutSwitch(layout, slug, deps);
        try {
            await deps.save({ revision: layout.revision, themeSlug: slug, document });
            return;
        } catch (saveError) {
            if (attempt > 0 || !isStaleRevision(saveError)) throw saveError;
            layout = await deps.freshLayout();
        }
    }
}
