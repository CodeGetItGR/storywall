import type { Draft } from 'immer';

import type { EventThemeDto, ThemePresetDto } from '@/lib/api/types';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { EditorHeld } from '@/lib/invitation/editorStore';
import type { OpeningChoice } from '@/lib/openings/openings';

// A wall preset picked in edit mode, written to the event on Save. presetId null: "No theme".
export type HeldWall = { presetId: string | null; theme: EventThemeDto | null };

// A wall preset as picked. applied: it is the one already on the event, so nothing is held for it.
export type WallPick = HeldWall & { applied: boolean };

// What the feed editor holds in the editor store beside the layout, with undo and redo (KAN-329): a picked wall
// preset, and the event's title as typed on the cover. Absent: nothing held, the event's own.
export type FeedHeld = { wall?: HeldWall; title?: string };

export function feedHeld(held: EditorHeld): FeedHeld {
    return held as FeedHeld;
}

// The editor store's recipe for the held wall preset of a pick: none for the preset already on the event.
export function holdWallPick(pick: WallPick | undefined) {
    return (held: Draft<Record<string, unknown>>) => {
        if (pick && !pick.applied) held.wall = { presetId: pick.presetId, theme: pick.theme };
        else delete held.wall;
    };
}

// The event theme a preset would apply, for drawing it before it is saved.
export function presetAsEventTheme(preset: ThemePresetDto): EventThemeDto {
    return {
        presetKey: preset.key,
        backgroundColor: preset.backgroundColor,
        illustrationUrl: preset.illustrationUrl,
        titleColor: preset.titleColor,
        headingFont: preset.headingFont,
    };
}

// The editor store's recipe for a planned theme switch: the planned document takes over.
export function replaceFeedDocument(next: InvitationDocument) {
    return (draft: Draft<InvitationDocument>) => {
        draft.themeId = next.themeId;
        draft.overrides = next.overrides;
        draft.sections = next.sections;
    };
}

// How the invitation opens: one of the openings, or none.
export function setFeedOpening(choice: OpeningChoice) {
    return (draft: Draft<InvitationDocument>) => {
        draft.overrides.opening = choice;
    };
}

// The feed's one background colour; undefined goes back to the theme's backgrounds.
export function setFeedBackground(color: string | undefined) {
    return (draft: Draft<InvitationDocument>) => {
        if (color === undefined) delete draft.overrides.backgroundColor;
        else draft.overrides.backgroundColor = color;
    };
}
