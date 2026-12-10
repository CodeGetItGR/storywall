'use client';

import './handles.css';

import { type ReactNode, useContext, useMemo } from 'react';

import { CanvasHandlesContext, type CanvasHandlesValue } from '@/components/saveMyDate/editor/handles/CanvasHandlesContext';
import { canvasToolRenderers } from '@/components/saveMyDate/editor/handles/canvasToolRenderers';
import { TextSpacingHandles } from '@/components/saveMyDate/editor/handles/TextSpacingHandles';
import type { FrameChoice } from '@/components/saveMyDate/editor/photos/FrameSettingsTool';
import { TextEditingContext } from '@/components/saveMyDate/editor/text/TextEditingContext';
import { useEditorMode } from '@/hooks/useEditorMode';
import { usePhotoUploadsContext } from '@/hooks/usePhotoUploadsContext';
import { useScheduleNote } from '@/hooks/useScheduleNote';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import type { EventFieldLinks } from '@/lib/invitation/eventData';
import type { InvitationEventData } from '@/lib/invitation/eventLinks';

type CanvasHandlesProps = {
    store: InvitationEditorStore;
    // The theme's frames, for the admin's frame list.
    frames?: readonly FrameChoice[];
    // The host's event and its pages: for the locks in the link popups, and the note under a schedule with no session (KAN-326). A theme has none.
    event?: InvitationEventData | null;
    fieldLinks?: EventFieldLinks | null;
    // The canvas: its sections, spacers, images and frames get their handles.
    children: ReactNode;
};

const NO_FRAMES: readonly FrameChoice[] = [];

// The resize and spacing handles of the canvas. Every drag is an edit of the
// editor store, so it is undone and saved like any other change.
export function CanvasHandles({ store, frames = NO_FRAMES, event = null, fieldLinks = null, children }: CanvasHandlesProps) {
    const mode = useEditorMode();
    const withPhotos = usePhotoUploadsContext() !== null;
    // Only the admin types a theme's sample rows: no note for them.
    const scheduleNote = useScheduleNote(mode === 'admin' ? null : event, fieldLinks?.schedule);
    const value = useMemo<CanvasHandlesValue>(() => {
        const { edit } = store.getState();
        return { mode, edit, tools: canvasToolRenderers(mode, edit, { withPhotos, frames, store, event, fieldLinks }), scheduleNote };
    }, [event, fieldLinks, frames, mode, store, withPhotos, scheduleNote]);
    const text = useContext(TextEditingContext);

    return (
        <CanvasHandlesContext.Provider value={value}>
            {children}

            {/* Space above and below the text being edited (admins) */}
            {mode === 'admin' && text?.active && text.element && (
                <TextSpacingHandles element={text.element} target={text.active} style={text.snapshot?.style} edit={value.edit} />
            )}
        </CanvasHandlesContext.Provider>
    );
}
