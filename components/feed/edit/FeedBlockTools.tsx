'use client';

import { Eye, EyeOff, GripVertical, LoaderCircle, Lock, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { FEED_TOOL_CLASS } from '@/components/feed/edit/feedToolClass';
import { SectionToolButton } from '@/components/saveMyDate/editor/sections/SectionToolButton';
import { type FeedBlockToolActions, useFeedBlockHandlers } from '@/hooks/useFeedBlockHandlers';
import type { SectionDragHandle } from '@/hooks/useSectionSortable';
import type { FeedBlockControls } from '@/lib/feedEditing';
import type { InvitationSection } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';

type FeedBlockToolsProps = {
    section: InvitationSection;
    controls: FeedBlockControls;
    drag: SectionDragHandle;
    actions: FeedBlockToolActions;
    // The block is selected: only then does it show its buttons.
    selected: boolean;
    onCard: boolean;
    uploading: boolean;
};

// A card's tools sit inside it (FeedModuleBlock), 12 px from its edges. The block starts at the card's top:
// the card's own margin collapses out of it.
const CARD_PLACE = 'inset-x-7 top-3';
// The cover starts behind edit mode's own buttons (useFeedEditTopSpace).
const COVER_PLACE = 'inset-x-4 top-[calc(0.75rem+var(--feed-edit-top,0px))]';
const LABEL = 'pointer-events-none flex shrink-0 items-center gap-1 rounded-full border border-black/10 bg-white/95 px-2.5 py-1 text-[11px] text-[#555]';

// One block's tools (owner's mockup, 2026-12-21): remove and the eye on the left, the drag handle on the right, on the
// selected block only. What a block is (hidden, members only) shows on every block. Its settings open from the bar.
// Blocks move only by dragging (keyboard too: Space, arrows, Space).
export function FeedBlockTools({ section, controls, drag, actions, selected, onCard, uploading }: FeedBlockToolsProps) {
    const t = useTranslations('InvitationEditor.sections');
    const tLayout = useTranslations('FeedLayout');
    const on = useFeedBlockHandlers(section.id, actions);
    const { activator, attributes, listeners } = drag;

    return (
        // transition-none keeps the tools instant, as in the old editor's toolbar (SectionToolbar).
        <div
            data-feed-block-tools
            className={cn(
                'pointer-events-none absolute z-40 flex items-start justify-between gap-2 transition-none',
                onCard ? CARD_PLACE : section.type === 'feedCover' ? COVER_PLACE : 'inset-x-4 top-3',
            )}
        >
            <div className="flex min-h-8 min-w-0 items-center gap-2">
                {/* Remove */}
                {selected && controls.canDelete && (
                    <SectionToolButton label={t('delete')} onClick={on.remove} className={cn('pointer-events-auto', FEED_TOOL_CLASS)}>
                        <X aria-hidden="true" />
                    </SectionToolButton>
                )}
                {/* Visibility */}
                {selected && controls.canHide && (
                    <SectionToolButton
                        label={section.visible ? t('hide') : t('show')}
                        isOff={!section.visible}
                        onClick={on.toggleVisible}
                        className={cn('pointer-events-auto', FEED_TOOL_CLASS)}
                    >
                        {section.visible ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
                    </SectionToolButton>
                )}
                {/* Hidden from guests */}
                {!section.visible && <span className={LABEL}>{t('hidden')}</span>}
                {/* Members only */}
                {section.membersOnly && (
                    <span className={LABEL}>
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        {tLayout('membersOnly')}
                    </span>
                )}
                {/* A photo on its way */}
                {uploading && (
                    <span className={cn(LABEL, 'px-1.5')}>
                        <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    </span>
                )}
            </div>

            {/* Drag */}
            {selected && controls.movable && (
                <SectionToolButton
                    ref={activator}
                    label={t('drag')}
                    className={cn(FEED_TOOL_CLASS, 'pointer-events-auto cursor-grab touch-none active:cursor-grabbing')}
                    {...attributes}
                    {...listeners}
                >
                    <GripVertical aria-hidden="true" />
                </SectionToolButton>
            )}
        </div>
    );
}
