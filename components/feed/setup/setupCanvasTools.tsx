import { FieldPhotoTools } from '@/components/saveMyDate/editor/photos/FieldPhotoTools';
import { graduateMoveTool, graduatePhotoSlot, type GraduatePhotoTool } from '@/lib/feedGraduates';
import type { CanvasTools } from '@/lib/invitation/canvasTools';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';

// The setup guide's only tools in its picture: a photo moves and zooms there. The sheet adds and changes it.
// raised: clear of a name at the photo's bottom.
export function setupCanvasTools(edit: InvitationEditorState['edit'], { raised = false } = {}): CanvasTools {
    return { fieldPhoto: (photo) => <FieldPhotoTools photo={photo} edit={edit} hasCamera={raised} staysInView={!raised} /> };
}

// The same over each graduate's photo on the top.
export function setupGraduateTool(edit: InvitationEditorState['edit'], coverId: string): GraduatePhotoTool {
    const tools = setupCanvasTools(edit, { raised: true });
    return function GraduateMoveTools(graduate, photo, src) {
        return (
            <div className="absolute inset-0">
                {photo}
                {/* Move and zoom */}
                {graduateMoveTool(tools, graduatePhotoSlot(coverId, graduate.id), graduate, src)}
            </div>
        );
    };
}
