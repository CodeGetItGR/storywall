'use client';

import { Pencil } from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { HostPostMarker } from '@/components/feed/post/PostAuthorAvatar';
import { FeedPromptEditForm } from '@/components/feed/prompt/FeedPromptEditForm';
import { MediaFileInput } from '@/components/ui/MediaFileInput';
import { useFeedPhotoPrompt } from '@/hooks/useFeedPhotoPrompt';
import type { FeedPromptEdit } from '@/hooks/useFeedPromptEdit';
import { PROMPT_ONLY_SLOT } from '@/lib/feed/promptCards';

type FeedPromptPostProps = {
    // The event's name, as the post's author.
    author: string;
    // The host's prompt; null without one.
    text: string | null;
    // The in-place edit, for a host who may change the prompt; null for everyone else.
    edit: FeedPromptEdit | null;
    // The edit's callback ref for the pencil, which takes focus back as the text box closes.
    pencilRef?: (node: HTMLButtonElement | null) => void;
    // Which of the feed's prompt places this is (lib/feed/promptCards.ts): only the place being edited shows the text box.
    slot?: string;
};

// The host's photo prompt between the posts (owner, 2026-12-11), drawn as a post from the host: their prompt as its text
// and a photo slot under it. A tap picks photos, then opens the post composer with them. A viewer who can't post sees
// nothing, and nor does a guest without a prompt.
// KAN-344: a host edits it in place with the pencil; without a prompt they see the question it answers. While one place
// is edited, the others keep the post and hide their pencils.
export function FeedPromptPost({ author, text, edit, pencilRef, slot = PROMPT_ONLY_SLOT }: FeedPromptPostProps) {
    const t = useTranslations('FeedEditor');
    const tPrompt = useTranslations('FeedSections.prompt');
    const { canPost, accept, inputRef, pick, onFiles } = useFeedPhotoPrompt();
    const prompt = text?.trim() ?? '';
    if (!edit && (!canPost || !prompt)) return null;
    const draft = edit?.slot === slot ? edit.draft : null;
    function openHere() {
        edit?.open(slot);
    }

    return (
        <article
            data-testid="feed-prompt-post"
            className="relative border-b border-event-card-line bg-event-card font-sans lg:mx-2 lg:my-4 lg:rounded-xl lg:border"
        >
            {/* Header */}
            <div className="flex items-center gap-3 px-2 pt-4 pb-3">
                <HostPostMarker name={author} />
                <p className="min-w-0 truncate text-sm leading-tight font-semibold text-ink">{author}</p>
                {edit && edit.slot === null && (
                    <button
                        type="button"
                        ref={pencilRef}
                        data-prompt-slot={slot}
                        onClick={openHere}
                        aria-label={t('edit')}
                        className="ml-auto flex size-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted focus-ring"
                    >
                        <Pencil className="size-4" aria-hidden="true" />
                    </button>
                )}
            </div>

            {edit && draft !== null ? (
                // Edit
                <FeedPromptEditForm edit={edit} draft={draft} />
            ) : prompt ? (
                <>
                    {/* Prompt */}
                    <p className="px-4 pb-3 text-[15px] leading-relaxed text-balance wrap-break-word text-ink">{prompt}</p>

                    {/* Photo slot */}
                    {canPost && (
                        <div className="px-4 pb-4">
                            <button
                                type="button"
                                onClick={pick}
                                className="flex w-full flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[#f2885c]/50 px-6 py-6 text-center focus-ring"
                            >
                                <Image src="/icons/camera.svg" alt={t('addPhoto')} width={34} height={28} className="h-auto w-[34px]" unoptimized />
                                {/* The icon's alt already names the action */}
                                <span aria-hidden="true" className="flex h-11 items-center rounded-full bg-(image:--logo) px-6 text-sm font-semibold text-white">
                                    {t('addPhoto')}
                                </span>
                            </button>
                        </div>
                    )}
                </>
            ) : (
                // No prompt yet: the host sees the question it answers
                <p className="px-4 pb-4 text-[15px] leading-relaxed text-ink-muted">{tPrompt('question')}</p>
            )}

            {/* Photo picker: opened by the slot's button only */}
            <MediaFileInput ref={inputRef} accept={accept} multiple className="sr-only" onChange={onFiles} aria-hidden="true" tabIndex={-1} />
        </article>
    );
}
