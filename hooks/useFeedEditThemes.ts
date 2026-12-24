'use client';

import { useQueryClient } from '@tanstack/react-query';
import { type RefObject, useCallback, useMemo, useRef, useState } from 'react';
import { useStore } from 'zustand';

import { fetchInvitationTheme } from '@/hooks/useInvitationThemeCards';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { feedHeld, holdWallPick, replaceFeedDocument, setFeedBackground, type WallPick } from '@/lib/feedEditTheme';
import { type FeedLayoutView, wallThemeDesign } from '@/lib/feedLayout';
import { hasThemeDesign } from '@/lib/feedThemeLook';
import { planFeedThemeSwitch, planFeedWallSwitch } from '@/lib/feedThemes';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import type { PhotoTone } from '@/lib/invitation/photoContrast';
import type { MediaResolver, SlotTones } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';
import { readFeedVersion, readThemePreview } from '@/lib/invitation/themePreview';
import { themeImageIds } from '@/lib/invitation/themeSwitch';

type ThemeLook = { theme: ThemeDesign; media: MediaResolver; pageTone: PhotoTone | null; slotTones: SlotTones | null };

// The theme edit mode shows, held until Save. A Save my date theme lives in the editor store (its slug and the
// planned document); its design and images are kept here per theme, like the old editor's. A wall preset is held
// with the layout in the store's held values (with undo, KAN-329) and previewed in place of event.theme. A theme pick clears the solid colour; a solid colour goes on
// the plain look ("No theme").
// saveInFlight: set while Save is on its way; a pick then is ignored, so Save writes what was on screen when tapped.
export function useFeedEditThemes(
    event: Pick<EventDetailResponseDto, 'eventType' | 'theme' | 'modules' | 'createdAt'>,
    store: InvitationEditorStore,
    opened: FeedLayoutView,
    themeSlug: string,
    saveInFlight: RefObject<boolean>,
) {
    const queryClient = useQueryClient();
    const [looks, setLooks] = useState<Record<string, ThemeLook>>(() =>
        opened.themeSlug ? { [opened.themeSlug]: { theme: opened.theme, media: opened.media, pageTone: opened.pageTone, slotTones: opened.slotTones } } : {},
    );
    const heldWall = useStore(store, (state) => feedHeld(state.held).wall);
    const [switching, setSwitching] = useState(false);
    // The plain look is loading for a solid colour, which goes on being mixed meanwhile.
    const [pickingSolid, setPickingSolid] = useState(false);
    const solid = useRef<string | undefined>(undefined);
    // Set synchronously: two taps in one tick both see switching false.
    const busy = useRef(false);

    const loadTheme = useCallback(
        (slug: string) => queryClient.fetchQuery({ queryKey: invitationThemeKeys.publicTheme(slug), queryFn: () => fetchInvitationTheme(slug) }),
        [queryClient],
    );
    // The images of the theme being left, so none stay behind; a theme that no longer loads leaves none to strip.
    const leavingImageIds = useCallback(async () => {
        const current = store.getState().themeSlug;
        if (!current) return new Set<string>();
        return loadTheme(current).then(
            (theme) => themeImageIds(theme.assetUrls),
            () => new Set<string>(),
        );
    }, [loadTheme, store]);

    // The theme grid is also disabled while switching; these guards keep the hook safe on its own.
    const run = useCallback(
        async (step: () => Promise<void>) => {
            if (busy.current || saveInFlight.current) return;
            busy.current = true;
            setSwitching(true);
            try {
                await step();
            } catch {
                // A theme that doesn't load leaves the current one on screen.
            } finally {
                busy.current = false;
                setSwitching(false);
            }
        },
        [saveInFlight],
    );
    // Read by Save: true from the tap that starts a pick, before switching re-renders.
    const isSwitching = useCallback(() => busy.current, []);

    // Any card takes the feed's background colour off, its own card too.
    const clearSolid = useCallback(() => {
        if (store.getState().document.overrides.backgroundColor !== undefined) store.getState().edit(setFeedBackground(undefined));
    }, [store]);

    const pickInvitation = useCallback(
        (slug: string) =>
            run(async () => {
                const current = store.getState();
                const again = slug === current.themeSlug;
                if (again && hasThemeDesign(current.document)) {
                    clearSolid();
                    return;
                }
                const [target, oldIds] = await Promise.all([loadTheme(slug), leavingImageIds()]);
                const preview = readThemePreview(target);
                const document = planFeedThemeSwitch(
                    store.getState().document,
                    { ...preview, imageIds: themeImageIds(target.assetUrls), feedDocument: readFeedVersion(target) },
                    oldIds,
                );
                // The host's own photos keep resolving through the saved layout's images.
                const media: MediaResolver = (mediaId) => preview.media(mediaId) ?? opened.media(mediaId);
                setLooks((current) => ({ ...current, [slug]: { theme: preview.theme, media, pageTone: preview.pageTone, slotTones: preview.slotTones } }));
                // A theme saved before the finished look, picked again: the same theme, now with its design.
                if (again) store.getState().edit(replaceFeedDocument(document));
                else store.getState().switchTheme(slug, replaceFeedDocument(document), holdWallPick(undefined));
            }),
        [clearSolid, leavingImageIds, loadTheme, opened, run, store],
    );

    // The plan back to a wall look, from the Save my date theme on screen.
    const planWall = useCallback(
        async ({ theme, applied }: WallPick) => {
            const oldIds = await leavingImageIds();
            return planFeedWallSwitch(store.getState().document, wallThemeDesign(applied ? event.theme : theme), event.eventType, oldIds);
        },
        [event.eventType, event.theme, leavingImageIds, store],
    );

    // One undo step: the plain look's background colour goes, the preset is held (or let go, picked back to the applied one).
    const pickWall = useCallback(
        (pick: WallPick) =>
            run(async () => {
                if (store.getState().themeSlug) {
                    store.getState().switchTheme('', replaceFeedDocument(await planWall(pick)), holdWallPick(pick));
                    return;
                }
                store.getState().editHeld((held, document) => {
                    setFeedBackground(undefined)(document);
                    holdWallPick(pick)(held);
                });
            }),
        [planWall, run, store],
    );

    // plain: "No theme". The colour shows live while it's mixed; while the plain look loads, the last one mixed counts.
    const pickSolid = useCallback(
        (color: string, plain: WallPick) => {
            if (saveInFlight.current) return;
            solid.current = color;
            if (!store.getState().themeSlug) {
                store.getState().editHeld((held, document) => {
                    setFeedBackground(color)(document);
                    holdWallPick(plain)(held);
                }, 'backgroundColor');
                return;
            }
            void run(async () => {
                setPickingSolid(true);
                try {
                    const document = await planWall(plain);
                    const overrides = { ...document.overrides, backgroundColor: solid.current };
                    store.getState().switchTheme('', replaceFeedDocument({ ...document, overrides }), holdWallPick(plain));
                } finally {
                    setPickingSolid(false);
                }
            });
        },
        [planWall, run, saveInFlight, store],
    );

    const wallTheme = heldWall ? heldWall.theme : event.theme;
    const wallLook = useMemo(() => wallThemeDesign(wallTheme), [wallTheme]);
    const look: ThemeLook = themeSlug
        ? (looks[themeSlug] ?? { theme: opened.theme, media: opened.media, pageTone: opened.pageTone, slotTones: opened.slotTones })
        : { theme: wallLook, media: opened.media, pageTone: null, slotTones: null };

    return { ...look, look, heldWall, wallTheme, switching, pickingSolid, isSwitching, pickInvitation, pickWall, pickSolid };
}
