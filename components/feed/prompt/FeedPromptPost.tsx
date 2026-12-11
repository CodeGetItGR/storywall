'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { HostPostMarker } from '@/components/feed/post/PostAuthorAvatar';
import { useFeedPhotoPrompt } from '@/hooks/useFeedPhotoPrompt';

type FeedPromptPostProps = {
    // The event's name, as the post's author.
    author: string;
    text: string;
};

// The host's photo prompt between the posts (owner, 2026-12-11), drawn as a post from the host: their prompt as its text
// and a photo slot under it. A tap picks photos, then opens the post composer with them. A viewer who can't post sees
// nothing.
export function FeedPromptPost({ author, text }: FeedPromptPostProps) {
    const t = useTranslations('FeedEditor');
    const { canPost, accept, inputRef, pick, onFiles } = useFeedPhotoPrompt();
    if (!canPost || !text.trim()) return null;

    return (
        <article
            data-testid="feed-prompt-post"
            className="relative border-b border-event-card-line bg-event-card font-sans lg:mx-2 lg:my-4 lg:rounded-xl lg:border"
        >
            {/* Header */}
            <div className="flex items-center gap-3 px-2 pt-4 pb-3">
                <HostPostMarker name={author} />
                <p className="min-w-0 truncate text-sm leading-tight font-semibold text-ink">{author}</p>
            </div>

            {/* Prompt */}
            <p className="px-4 pb-3 text-[15px] leading-relaxed text-balance wrap-break-word text-ink">{text}</p>

            {/* Photo slot */}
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

            {/* Photo picker: opened by the slot's button only */}
            <input ref={inputRef} type="file" accept={accept} multiple className="sr-only" onChange={onFiles} aria-hidden="true" tabIndex={-1} />
        </article>
    );
}
