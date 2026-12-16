'use client';

import { ElementRemoveButton } from '@/components/saveMyDate/editor/handles/ElementRemoveButton';
import { ElementSizeHandle } from '@/components/saveMyDate/editor/handles/ElementSizeHandle';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';
import type { InvitationElement } from '@/lib/invitation/elements';

type SpacerElement = Extract<InvitationElement, { kind: 'spacer' }>;

// A spacer in edit mode, in both editors: the bar that sets its height, and its ✕ (KAN-336).
export function SpacerTools({ element, edit }: { element: SpacerElement; edit: InvitationEditorState['edit'] }) {
    return (
        <>
            {/* Height */}
            <ElementSizeHandle element={element} edit={edit} />

            {/* Delete */}
            <ElementRemoveButton elementId={element.id} edit={edit} className="absolute top-1/2 right-2 -translate-y-1/2" />
        </>
    );
}
