'use client';

import { ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { FeedBlockTextColorField } from '@/components/feed/edit/FeedBlockTextColorField';
import { FeedEditSheetFrame } from '@/components/feed/edit/FeedEditSheetFrame';
import { FeedPinnedField } from '@/components/feed/edit/FeedPinnedField';
import { FeedPromptField } from '@/components/feed/edit/FeedPromptField';
import { FeedReadyTextsList } from '@/components/feed/edit/FeedReadyTextsList';
import { FeedReadyTextsRow } from '@/components/feed/edit/FeedReadyTextsRow';
import { FeedSectionBackgroundFields } from '@/components/feed/edit/FeedSectionBackgroundFields';
import { FeedSectionPhotoField } from '@/components/feed/edit/FeedSectionPhotoField';
import { FeedSectionTextColorField } from '@/components/feed/edit/FeedSectionTextColorField';
import { SectionSettingsPanel } from '@/components/saveMyDate/editor/settings/SectionSettingsPanel';
import { SettingsToggle } from '@/components/saveMyDate/editor/settings/SettingsControls';
import type { FeedReadyTexts } from '@/hooks/useFeedReadyTexts';
import type { FeedSectionContent } from '@/hooks/useFeedSectionContent';
import type { FeedTextColorField } from '@/hooks/useFeedTextColorField';
import type { SettingsScope } from '@/hooks/useSectionSettingsPanel';
import { FEED_SECTION_COLORS } from '@/lib/feedColorControls';
import { feedSheetGroups } from '@/lib/feedEditing';
import type { PinnedPhoto } from '@/lib/feedPinned';
import type { PhotoProblem } from '@/lib/invitation/photoUpload';
import type { MediaResolver } from '@/lib/invitation/render';
import type { SettingsGroup } from '@/lib/invitation/sectionSettings';
import type { SettingsPart } from '@/lib/settingsPreview';

type FeedBlockSheetProps = {
    title: string;
    open: boolean;
    scope: SettingsScope | null;
    groups: SettingsGroup[];
    parts: SettingsPart[];
    partLabels: Record<SettingsPart, string>;
    isDesktop: boolean;
    // An admin's theme: opens beside the design panel.
    besidePanel?: boolean;
    // null: the block can't be members only (the cover, details and RSVP).
    membersOnly: boolean | null;
    onMembersOnly: (membersOnly: boolean) => void;
    // The photo prompt's line; null on every other block.
    promptText: string | null;
    onPromptText: (text: string) => void;
    // Pinned photos' photos; null on every other block.
    pinned: readonly PinnedPhoto[] | null;
    pinnedUploading: boolean;
    // Why the photo just picked for Pinned photos isn't in it.
    pinnedProblem?: PhotoProblem | null;
    media: MediaResolver;
    // A Save my date section's photo, text colour and background; null on every other block.
    content?: FeedSectionContent | null;
    // A feed block's one text colour (the cover, Description and Feed mode's sections with text); null on every other block.
    textColor?: FeedTextColorField | null;
    // The invitation text section's ready-made texts (KAN-341); null on every other block, and while there are none.
    readyTexts?: FeedReadyTexts | null;
    onAddPinned: (file: File) => void;
    onRemovePinned: (photoId: string) => void;
    onMovePinned: (activeId: string, overId: string) => void;
    onOpenPart: (part: SettingsPart) => void;
    onClose: () => void;
};

// The pencil's sheet, in one order on every section: its own inputs, Add photo, who sees it, then all its styling. A panel at the right on
// desktop, a sheet over the lower screen on phones; the feed above stays live either way.
export function FeedBlockSheet({
    title,
    open,
    scope,
    groups,
    parts,
    partLabels,
    isDesktop,
    besidePanel = false,
    membersOnly,
    onMembersOnly,
    promptText,
    onPromptText,
    pinned,
    pinnedUploading,
    pinnedProblem = null,
    media,
    content = null,
    textColor = null,
    readyTexts = null,
    onAddPinned,
    onRemovePinned,
    onMovePinned,
    onOpenPart,
    onClose,
}: FeedBlockSheetProps) {
    const t = useTranslations('FeedLayout');
    const { beforeParts, inputs, style } = feedSheetGroups(groups);
    const body = readyTexts?.listOpen ? (
        // Ready-made texts: in place of the settings until Back
        <FeedReadyTextsList readyTexts={readyTexts} />
    ) : (
        <div className="flex flex-col gap-5">
            {/* Ready-made texts */}
            {readyTexts && <FeedReadyTextsRow onOpen={readyTexts.openList} />}

            {/* Graduates: above the cover's photo and title */}
            {scope && beforeParts.length > 0 && <SectionSettingsPanel scope={scope} groups={beforeParts} />}

            {/* Prompt */}
            {promptText !== null && <FeedPromptField text={promptText} onChange={onPromptText} />}

            {/* Pinned photos */}
            {pinned !== null && (
                <FeedPinnedField
                    photos={pinned}
                    media={media}
                    uploading={pinnedUploading}
                    problem={pinnedProblem}
                    onAdd={onAddPinned}
                    onRemove={onRemovePinned}
                    onMove={onMovePinned}
                />
            )}

            {/* Event details */}
            {parts.length > 0 && (
                <div className="flex flex-col gap-1.5">
                    {parts.map((part) => (
                        <FeedBlockPartRow key={part} part={part} label={partLabels[part]} onOpen={onOpenPart} />
                    ))}
                </div>
            )}

            {/* The section's own inputs */}
            {scope && inputs.length > 0 && <SectionSettingsPanel scope={scope} groups={inputs} />}

            {/* Add photo */}
            {content && !groups.includes('galleryPhotos') && (
                <FeedSectionPhotoField uploading={content.uploading} problem={content.problem} onPhoto={content.onPhoto} />
            )}

            {/* Who sees it */}
            {membersOnly !== null && (
                <SettingsToggle label={t('membersOnly')} hint={t('membersOnlyNote')} checked={membersOnly} onChange={onMembersOnly} />
            )}

            {/* Text colour: off for now (lib/feedColorControls.ts) */}
            {FEED_SECTION_COLORS && content && <FeedSectionTextColorField value={content.textColor} themeColors={content.themeColors} onChange={content.onTextColor} />}
            {FEED_SECTION_COLORS && textColor && <FeedBlockTextColorField field={textColor} />}

            {/* Style */}
            {scope && style.length > 0 && <SectionSettingsPanel scope={scope} groups={style} />}

            {/* Background: off for now (lib/feedColorControls.ts) */}
            {FEED_SECTION_COLORS && content && <FeedSectionBackgroundFields {...content.background} themeColors={content.themeColors} />}
        </div>
    );

    return (
        <FeedEditSheetFrame open={open} title={title} isDesktop={isDesktop} besidePanel={besidePanel} onClose={onClose}>
            {body}
        </FeedEditSheetFrame>
    );
}

type FeedBlockPartRowProps = { part: SettingsPart; label: string; onOpen: (part: SettingsPart) => void };

// One event field, opened in the Settings page's own editor.
function FeedBlockPartRow({ part, label, onOpen }: FeedBlockPartRowProps) {
    const open = useCallback(() => onOpen(part), [onOpen, part]);

    return (
        <button
            type="button"
            onClick={open}
            className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg bg-(--smd-editor-control) px-3 text-left text-[13px] text-(--smd-editor-text) transition-colors hover:bg-white/10"
        >
            {label}
            <ChevronRight className="h-4 w-4 text-(--smd-editor-muted)" aria-hidden="true" />
        </button>
    );
}
