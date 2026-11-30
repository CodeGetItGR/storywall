'use client';

import { MessageCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

import { PostAuthorAvatar } from '@/components/feed/post/PostAuthorAvatar';
import { PostReactionPicker } from '@/components/feed/post/PostReactionPicker';
import { ReactionSummary } from '@/components/feed/post/ReactionSummary';
import { TranslateToggle } from '@/components/feed/post/TranslateToggle';
import { useAppConfig } from '@/hooks/useAppConfig';
import { useContentTranslation } from '@/hooks/useContentTranslation';
import { useMemberAvatarUrl } from '@/hooks/useMemberAvatarUrl';
import { openPostModal } from '@/hooks/usePostModal';
import type { PostResponseDto } from '@/lib/api/types';
import { isEventWritable } from '@/lib/eventLifecycle';
import { cn, timeAgoParts } from '@/lib/utils';
import { useActiveEvent } from '@/providers/EventProvider';

interface PostMediaViewerInfoProps {
    post: PostResponseDto;
}

// Expandable caption: clamped to 3 lines, tapping the text toggles it open
// (scrolling if it's still too long) and closed again.
function PostMediaCaption({ postId, content }: { postId: string; content: string }) {
    const [expanded, setExpanded] = useState(false);
    const translation = useContentTranslation({ kind: 'post', id: postId, text: content });

    function toggleExpanded() {
        setExpanded((value) => !value);
    }

    return (
        <div className="mt-2">
            {/* Caption text */}
            <button type="button" onClick={toggleExpanded} aria-expanded={expanded} className="block w-full text-left">
                <p className={cn('text-sm leading-relaxed whitespace-pre-wrap text-white', expanded ? 'max-h-40 overflow-y-auto' : 'line-clamp-3')}>
                    {translation.isShowingTranslation ? translation.translatedText : content}
                </p>
            </button>

            {/* Translate */}
            {translation.canTranslate && <TranslateToggle translation={translation} tone="onDark" />}
        </div>
    );
}

export function PostMediaViewerInfo({ post }: PostMediaViewerInfoProps) {
    const t = useTranslations('PostCard');
    const activeEvent = useActiveEvent();
    const memberAvatarUrl = useMemberAvatarUrl();
    const { data: appConfig } = useAppConfig();

    const authorName = post.author?.displayName ?? t('unknownAuthor');
    const timeAgo = useMemo(() => timeAgoParts(post.createdAt), [post.createdAt]);
    const canWrite = isEventWritable(activeEvent?.status);
    const reactionTypes = appConfig?.reactionTypesByEventType[post.eventType ?? activeEvent?.eventType ?? ''] ?? [];

    function openComments() {
        openPostModal(post.id);
    }

    return (
        <div className="media-viewer-overlay w-full bg-gradient-to-t from-black/85 via-black/55 to-transparent px-4 pt-10 pb-4">
            {/* Author */}
            <PostAuthorAvatar avatarUrl={memberAvatarUrl(post.authorMemberId, post.author?.avatarUrl)} name={authorName} timeAgo={timeAgo} />

            {/* Caption */}
            {post.content && <PostMediaCaption postId={post.id} content={post.content} />}

            {/* Engagement actions */}
            <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <PostReactionPicker post={post} disabled={!canWrite} />
                    <button
                        type="button"
                        onClick={openComments}
                        className="flex min-h-10 items-center gap-1.5 rounded-full px-1.5 py-2 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
                        aria-label={t('comments', { count: post.commentCount })}
                    >
                        <MessageCircle className="h-5 w-5" strokeWidth={1.8} />
                        <span className="tabular-nums">{post.commentCount}</span>
                    </button>
                </div>
                {post.reactionCount > 0 && (
                    <button
                        type="button"
                        onClick={openComments}
                        className="flex min-h-10 items-center rounded-full px-1.5 py-2 transition-[opacity,scale] hover:opacity-80 active:scale-[0.97]"
                        aria-label={t('openReactions')}
                    >
                        <ReactionSummary counts={post.reactionCounts} reactionTypes={reactionTypes} />
                    </button>
                )}
            </div>
        </div>
    );
}
