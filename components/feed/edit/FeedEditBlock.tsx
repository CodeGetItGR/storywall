'use client';

import '@/components/saveMyDate/editor/editor.css';

import type { ReactNode } from 'react';

import { FeedBlockTools } from '@/components/feed/edit/FeedBlockTools';
import { FeedNative } from '@/components/feed/layout/FeedLook';
import { type FeedBlockToolActions, useFeedBlockHandlers } from '@/hooks/useFeedBlockHandlers';
import { useSectionSortable } from '@/hooks/useSectionSortable';
import type { FeedBlockControls } from '@/lib/feedEditing';
import type { InvitationSection } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';

type FeedEditBlockProps = {
    section: InvitationSection;
    name: string;
    controls: FeedBlockControls;
    actions: FeedBlockToolActions;
    // The block the host is working on: dashed lines above and below it, and its tools.
    selected?: boolean;
    // The block is a white card (lib/feedSchedule drawsCard): its tools sit inside it.
    onCard?: boolean;
    // One of its photos is on its way.
    uploading?: boolean;
    // A Save my date block's height bar, on its bottom edge while selected (KAN-340).
    heightHandle?: ReactNode;
    children: ReactNode;
};

// One block of the feed while editing: dimmed when hidden. A tap anywhere on it, or keyboard focus, selects it, on top of
// what the tap does there (typing in a text, a photo's camera); its settings open from the bar's ⚙.
// Only middle blocks drag; the rest pass locked to the sortable, so they stay put.
export function FeedEditBlock({
    section,
    name,
    controls,
    actions,
    selected = false,
    onCard = false,
    uploading = false,
    heightHandle,
    children,
}: FeedEditBlockProps) {
    const { setNodeRef, style, isDragging, drag } = useSectionSortable(section.id, name, !controls.movable);
    const { select } = useFeedBlockHandlers(section.id, actions);

    return (
        <div
            ref={setNodeRef}
            style={style}
            data-editor-section={section.id}
            role="group"
            aria-label={name}
            aria-current={selected || undefined}
            aria-busy={uploading || undefined}
            // A tab stop, so the keyboard can select a block with nothing to type in.
            tabIndex={0}
            onClickCapture={select}
            onFocusCapture={select}
            className={cn(
                'smd-editor relative outline-primary focus-visible:outline-2 focus-visible:-outline-offset-2',
                'after:pointer-events-none after:absolute after:inset-0 after:z-30 after:border-y after:border-dashed',
                selected ? 'after:border-(--page-ink-muted,rgb(0_0_0/0.45))' : 'after:border-transparent',
                isDragging && 'z-50 shadow-[0_10px_28px_rgba(0,0,0,0.35)]',
            )}
        >
            {/* Block: the tools float over its top; its content makes room for them while editing (FEED_TOOLS_ROOM) */}
            <div className={cn('min-h-14', !section.visible && 'opacity-[0.48]')}>{children}</div>

            {/* Editing tools: the app's own look, not the theme's (FeedNative undoes the invitation's element styles) */}
            <FeedNative className="contents font-sans">
                {/* Tools */}
                <FeedBlockTools
                    section={section}
                    controls={controls}
                    drag={drag}
                    actions={actions}
                    selected={selected}
                    onCard={onCard}
                    uploading={uploading}
                />

                {/* Height */}
                {selected && heightHandle}
            </FeedNative>
        </div>
    );
}
