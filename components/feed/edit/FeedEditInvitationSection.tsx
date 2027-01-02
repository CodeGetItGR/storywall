'use client';

import type { CSSProperties, ReactNode } from 'react';

import { InvitationSection } from '@/components/saveMyDate/invitation/InvitationSection';
import { useEditableRenderContext } from '@/hooks/useEditableRenderContext';
import { feedToolsRoom } from '@/lib/feedToolsRoom';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection as Section } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';

type FeedEditInvitationSectionProps = { section: Section; index: number; ctx: RenderContext; endLine?: ReactNode };

// A Save my date block in edit mode: drawn as on the feed, with its text typed in place and room for its tools over
// its content, on the section's own background. The room makes it taller by as much, whatever height it keeps (KAN-340).
export function FeedEditInvitationSection({ section, index, ctx, endLine }: FeedEditInvitationSectionProps) {
    const editableCtx = useEditableRenderContext(ctx);
    const room = feedToolsRoom(section);
    const style = { '--feed-tools-room': `${room.padding}px`, '--feed-min-height': room.minHeight && `${room.minHeight}px` } as CSSProperties;
    return (
        // Important: invitation.css is unlayered, and a section's saved height and padding are inline.
        <div className={cn('[&>section]:pt-(--feed-tools-room)!', room.minHeight && '[&>section]:min-h-(--feed-min-height)!')} style={style}>
            <InvitationSection section={section} index={index} ctx={editableCtx} endLine={endLine} />
        </div>
    );
}
