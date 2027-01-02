'use client';

import { createContext, useContext } from 'react';

import type { InvitationEditorState } from '@/lib/invitation/editorStore';
import type { PhotoFrameElement } from '@/lib/invitation/photoFrame';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

// Edit mode's tools on the cover's frame: move and zoom the photo, and add the event's cover photo (no camera on an
// admin's theme feed, whose sample event keeps its own).
export type FeedCoverFrameTools = {
    edit: InvitationEditorState['edit'];
    onAddPhoto?: () => void;
    // A finger on the photo moves it instead of scrolling the page (the setup guide's photo step).
    fingerMoves?: boolean;
};

// The theme's frame on the cover (KAN-329), in Invitation mode only. Each page draws its cover through its own
// function, so the top hands the frame here rather than through every page's props, as with the typed title.
export type FeedCoverFrame = {
    element: PhotoFrameElement;
    // The layout's cover block, which keeps where the photo sits in the frame.
    cover: InvitationSection;
    ctx: RenderContext;
    // Absent for guests and the host's preview.
    tools?: FeedCoverFrameTools;
};

export const FeedCoverFrameContext = createContext<FeedCoverFrame | null>(null);

export function useFeedCoverFrameContext(): FeedCoverFrame | null {
    return useContext(FeedCoverFrameContext);
}
