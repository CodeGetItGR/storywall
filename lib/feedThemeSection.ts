import { type FeedThemeSwitchTarget, planFeedThemeSwitch } from '@/lib/feedThemes';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationSection } from '@/lib/invitation/sections';
import { type InvitationThemePublicDto, readFeedVersion, readThemePreview } from '@/lib/invitation/themePreview';
import { themeImageIds } from '@/lib/invitation/themeSwitch';

// What a switch to a theme takes from its public answer; null when it isn't in the format the renderer draws, and for a
// design made of files (KAN-363), which gives a section no look of its own.
export function feedThemeTarget(dto: InvitationThemePublicDto): FeedThemeSwitchTarget | null {
    if (dto.pack) return null;
    try {
        return { ...readThemePreview(dto), imageIds: themeImageIds(dto.assetUrls), feedDocument: readFeedVersion(dto) };
    } catch {
        return null;
    }
}

// A section about to be added to an invitation on a theme, in the look it would have had there when the theme was picked.
// Without a theme (or while it hasn't loaded) it stays plain.
export function themedSection(section: InvitationSection, document: InvitationDocument, target: FeedThemeSwitchTarget | null): InvitationSection {
    if (!target) return section;
    const { sections } = planFeedThemeSwitch({ ...document, sections: [...document.sections, section] }, target, new Set());
    return sections.find(({ id }) => id === section.id) ?? section;
}
