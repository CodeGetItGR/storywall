'use client';

import { useQueries, type UseQueryResult } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useInvitationFonts } from '@/hooks/useAdminInvitationThemes';
import { useHostThemes } from '@/hooks/useInvitationThemeCatalogue';
import { api } from '@/lib/api/client';
import { designFontFamily } from '@/lib/designs/fonts';
import { isHexColor } from '@/lib/eventTheme';
import { themeDesignSchema } from '@/lib/invitation/theme';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';
import { invitationThemeEndpoint, type InvitationThemePublicDto } from '@/lib/invitation/themePreview';
import { uploadedFontFaceCss } from '@/lib/invitation/uploadedFonts';

const THEME_STALE_MS = 5 * 60_000;

// A design made of files answers too: only a list that has them names one.
export function fetchInvitationTheme(slug: string): Promise<InvitationThemePublicDto> {
    return api.get<InvitationThemePublicDto>(invitationThemeEndpoint(slug, { designs: true }));
}

export type InvitationThemeCard = {
    slug: string;
    name: string;
    cardColor: string | null;
    illustrationUrl: string | null;
    // From the theme's design, once it has loaded; a design made of files has them in the list.
    titleFontFamily: string | null;
    titleColor: string | null;
};

// Stable, so the combined list keeps its identity between renders.
function designsOf(results: UseQueryResult<InvitationThemePublicDto>[]) {
    return results.map((result) => result.data);
}

// The event type's Save my date themes as Theme page cards. Each card shows at once from the catalogue;
// its title font and colour follow when the theme's design loads. designs: with the designs made of files (KAN-363), whose
// cards need no more than the list: a pack is loaded only when it is picked.
export function useInvitationThemeCards(eventType: string, { enabled, designs = false }: { enabled: boolean; designs?: boolean }) {
    const catalogue = useHostThemes(eventType, { enabled, designs });
    const listed = useMemo(
        () => (enabled ? (catalogue.themes ?? []).filter((theme) => theme.eventType === eventType) : []),
        [enabled, catalogue.themes, eventType],
    );
    const themes = useQueries({
        queries: listed.map((theme) => ({
            queryKey: invitationThemeKeys.publicTheme(theme.slug),
            queryFn: () => fetchInvitationTheme(theme.slug),
            staleTime: THEME_STALE_MS,
            enabled: theme.kind !== 'PACK',
        })),
        combine: designsOf,
    });
    // The font files list is public (the published invitation reads it too).
    const fonts = useInvitationFonts(listed.length > 0);

    const cards = useMemo<InvitationThemeCard[]>(
        () =>
            listed.map((theme, index) => {
                const design = themeDesignSchema.safeParse(themes[index]?.design);
                const primary = theme.titleColor ?? (design.success ? design.data.colors.primary : null);
                const titleFont = theme.titleFont ? designFontFamily(theme.titleFont, fonts.data ?? []) : null;
                return {
                    slug: theme.slug,
                    name: theme.name,
                    cardColor: theme.cardColor,
                    illustrationUrl: theme.cardThumbUrl,
                    titleFontFamily: titleFont ?? (design.success ? design.data.fonts.title : null),
                    titleColor: primary && isHexColor(primary) ? primary : null,
                };
            }),
        [listed, themes, fonts.data],
    );

    const fontFaces = useMemo(
        () => uploadedFontFaceCss(fonts.data ?? [], [themes.map((theme) => theme?.design ?? null), listed.map((theme) => theme.titleFont ?? null)]),
        [fonts.data, themes, listed],
    );

    return { cards, fontFaces, isLoading: enabled && catalogue.isPending };
}
