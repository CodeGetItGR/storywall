'use client';

import { SectionHeightHandle } from '@/components/saveMyDate/editor/handles/SectionHeightHandle';
import { feedToolsRoom } from '@/lib/feedToolsRoom';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';
import type { InvitationSection } from '@/lib/invitation/sections';

type FeedSectionHeightHandleProps = {
    section: Pick<InvitationSection, 'id' | 'type' | 'style'>;
    edit: InvitationEditorState['edit'];
};

// A Save my date block's height in the feed editor (KAN-340): the old editor's grey bar on the block's bottom edge, on
// the right, clear of the "+ Add section" button under it. Drag it, or the arrow keys; a double tap or Home resets it.
// The room the block makes for its tools while editing is taken off, so the height saved is the one guests see.
export function FeedSectionHeightHandle({ section, edit }: FeedSectionHeightHandleProps) {
    return <SectionHeightHandle section={section} edit={edit} extraTop={feedToolsRoom(section).extra} className="right-4 bottom-0 translate-y-1/2" />;
}
