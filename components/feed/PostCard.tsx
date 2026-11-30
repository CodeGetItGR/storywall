'use client';

import { MessageCircle, Pin } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useMemo, useState } from 'react';

import { MediaThumbnail } from '@/components/common/MediaThumbnail';
import { AnnouncementLabel } from '@/components/feed/post/AnnouncementLabel';
import { CommentsList } from '@/components/feed/post/CommentsList';
import { EditPostModal } from '@/components/feed/post/EditPostModal';
import { PostActionsMenu } from '@/components/feed/post/PostActionsMenu';
import { PostAuthorAvatar } from '@/components/feed/post/PostAuthorAvatar';
import { PostMediaViewer } from '@/components/feed/post/PostMediaViewer';
import { PostReactionPicker } from '@/components/feed/post/PostReactionPicker';
import { isAnnouncementPost, isSneakPeekPost } from '@/components/feed/post/postUtils';
import { ReactionSummary } from '@/components/feed/post/ReactionSummary';
import { SneakPeekLabel } from '@/components/feed/post/SneakPeekLabel';
import { TranslateToggle } from '@/components/feed/post/TranslateToggle';
import { AuthorRoleChip } from '@/components/memberRoles/AuthorRoleChip';
import { ReportTargetModal } from '@/components/reports/ReportTargetModal';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import { useAppConfig } from '@/hooks/useAppConfig';
import { useContentAccess } from '@/hooks/useContentAccess';
import { useContentTranslation } from '@/hooks/useContentTranslation';
import { useCustomRoleReport } from '@/hooks/useCustomRoleReport';
import { useMemberAvatarUrl } from '@/hooks/useMemberAvatarUrl';
import { openPostModal } from '@/hooks/usePostModal';
import { useDeletePost, useUpdatePost } from '@/hooks/usePosts';
import { useVendorPostViewTracking } from '@/hooks/useVendorPostViewTracking';
import type { PostResponseDto } from '@/lib/api/types';
import { canDeleteContent, canReportContent } from '@/lib/contentPermissions';
import { isEventWritable } from '@/lib/eventLifecycle';
import { cn, timeAgoParts } from '@/lib/utils';
import { useActiveEvent, useActiveMember, useIsHost } from '@/providers/EventProvider';

interface PostCardProps {
    post: PostResponseDto;
    showCommentLink?: boolean;
    isLcpCandidate?: boolean;
    // The feed's first card, rounded on top on phones too.
    isFirst?: boolean;
    // The feed's last card, at the very end of the page: no gap below it.
    endsPage?: boolean;
}

export function PostCard({ post, showCommentLink = true, isLcpCandidate = false, isFirst = false, endsPage = false }: PostCardProps) {
    const t = useTranslations('PostCard');
    const tRoles = useTranslations('MemberRoles');
    const [selectedMediaIndex, setSelectedMediaIndex] = useState<number | null>(null);
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [editOpen, setEditOpen] = useState(false);
    const [pinError, setPinError] = useState<string | null>(null);
    const [reportOpen, setReportOpen] = useState(false);
    const [roleReportOpen, setRoleReportOpen] = useState(false);

    const authorName = post.author?.displayName ?? t('unknownAuthor');
    const timeAgo = useMemo(() => timeAgoParts(post.createdAt), [post.createdAt]);
    const media = post.media;
    const hasComments = post.commentCount > 0;
    const isHostPost = post.author?.role === 'HOST';
    const isAnnouncement = isAnnouncementPost(post);
    const isSneakPeek = isSneakPeekPost(post);
    // Both kinds get the tint and a label row above the header.
    const isLabelled = isAnnouncement || isSneakPeek;
    const viewRef = useVendorPostViewTracking<HTMLElement>(post);

    const activeEvent = useActiveEvent();
    const activeMember = useActiveMember();
    const memberAvatarUrl = useMemberAvatarUrl();
    const { data: appConfig } = useAppConfig();
    const isHost = useIsHost();
    const contentAccess = useContentAccess();
    const toErrorMessage = useApiErrorMessage();
    const deletePost = useDeletePost(post.eventId);
    const updatePost = useUpdatePost(post.eventId);
    const translation = useContentTranslation({ kind: 'post', id: post.id, text: post.content });
    const canWrite = isEventWritable(activeEvent?.status);
    const isMyPost = activeMember?.id !== undefined && post.authorMemberId === activeMember.id;
    const isLocked = contentAccess.isLocked(post.id);
    // Editing stays with the author; a host may remove another member's post but not reword it.
    // A sneak peek is changed only from the vendor page, so here only a host can remove it.
    const canEditPost = (isMyPost || contentAccess.isDemoBuilder) && canWrite && !isLocked && !isSneakPeek;
    const canDeletePost =
        canDeleteContent({ isMember: Boolean(activeMember), isAuthor: isMyPost, isHost, canWrite }) && !isLocked && (!isSneakPeek || isHost);
    const canReportPost = canReportContent({
        isMember: Boolean(activeMember),
        isAuthor: isMyPost,
        targetTypeReportable: Boolean(appConfig?.reportTargetTypes?.includes('POST')),
    });
    const canReportRole = useCustomRoleReport(post.author);
    const canTogglePin = isHost && canWrite && !isLocked;
    const showHostPostBadge = isHostPost && !isHost;
    const reactionTypes = appConfig?.reactionTypesByEventType[post.eventType ?? activeEvent?.eventType ?? ''] ?? [];

    function openPost() {
        openPostModal(post.id);
    }

    function handleDeleteRequest() {
        if (!canDeletePost) return;
        setDeleteError(null);
        setConfirmDeleteOpen(true);
    }

    function handleCloseDeleteConfirm() {
        setConfirmDeleteOpen(false);
    }

    async function handleConfirmDelete() {
        try {
            await deletePost.mutateAsync(post.id);
            setConfirmDeleteOpen(false);
        } catch (error) {
            setDeleteError(toErrorMessage(error, t('deletePostFailed')));
        }
    }

    function handleEditRequest() {
        if (!canEditPost) return;
        setEditOpen(true);
    }

    function handleCloseEdit() {
        setEditOpen(false);
    }

    function handleOpenRoleReport() {
        if (canReportRole) setRoleReportOpen(true);
    }

    function handleCloseRoleReport() {
        setRoleReportOpen(false);
    }

    function handleOpenReport() {
        if (canReportPost) setReportOpen(true);
    }

    function handleCloseReport() {
        setReportOpen(false);
    }

    async function handleTogglePin() {
        if (!canTogglePin || updatePost.isPending) return;

        setPinError(null);
        const nextPinned = !post.isPinned;
        try {
            await updatePost.mutateAsync({ id: post.id, patch: { isPinned: nextPinned } });
        } catch (error) {
            setPinError(toErrorMessage(error, nextPinned ? t('pinPostFailed') : t('unpinPostFailed')));
        }
    }

    function handleOpenSingleMedia() {
        setSelectedMediaIndex(0);
    }

    function handleMediaClick(event: React.MouseEvent<HTMLButtonElement>) {
        const index = Number(event.currentTarget.dataset.index ?? 0);
        setSelectedMediaIndex(index);
    }

    function preventMediaContextMenu(event: React.MouseEvent<HTMLButtonElement>) {
        event.preventDefault();
    }

    function closeMediaViewer() {
        setSelectedMediaIndex(null);
    }

    return (
        <article
            className={cn(
                'relative border-b border-event-card-line bg-event-card',
                // The tint sits over the card colour, so it reads on every event theme.
                isLabelled && 'bg-linear-to-b from-primary/12 to-primary/5',
                // Phones: full width, joined to the next post. Desktop: a card of its own, rounded without clipping, since
                // the reaction menu and messages hang over its edges, and as wide as the music and vendor cards.
                'lg:mx-2 lg:my-4 lg:rounded-xl lg:border',
                isFirst && 'rounded-t-xl',
                endsPage && 'border-b-0 lg:mb-0 lg:rounded-b-none lg:border-b-0',
                // Its own colour continues behind the tab bar, or its comments' below.
                endsPage && !hasComments && 'max-md:pb-[calc(var(--tab-bar-h)+var(--overview-fab-room,0px))]',
                showHostPostBadge && 'pt-3 sm:pt-0',
            )}
            ref={viewRef}
        >
            {/* Label */}
            {isLabelled && <div className="px-4 pt-4">{isSneakPeek ? <SneakPeekLabel /> : <AnnouncementLabel />}</div>}

            {/* Header */}
            <div className={cn('flex items-center justify-between gap-2 px-2 pb-3', isLabelled ? 'pt-3' : 'pt-4')}>
                <PostAuthorAvatar
                    avatarUrl={memberAvatarUrl(post.authorMemberId, post.author?.avatarUrl)}
                    name={authorName}
                    timeAgo={timeAgo}
                    isHostPost={showHostPostBadge}
                    roleChip={<AuthorRoleChip author={post.author} />}
                />
                <div className="relative flex shrink-0 items-center gap-1">
                    {canTogglePin ? (
                        <button
                            type="button"
                            onClick={handleTogglePin}
                            disabled={updatePost.isPending}
                            aria-pressed={post.isPinned}
                            aria-label={post.isPinned ? t('unpinPost') : t('pinPost')}
                            title={post.isPinned ? t('unpinPost') : t('pinPost')}
                            className={cn(
                                'flex h-8 w-8 items-center justify-center rounded-full transition-colors',
                                post.isPinned ? 'text-primary hover:bg-primary/10' : 'text-ink-faint hover:bg-surface-muted hover:text-ink-muted',
                                updatePost.isPending && 'cursor-not-allowed opacity-60',
                            )}
                        >
                            <Pin className="h-4 w-4" strokeWidth={1.8} />
                        </button>
                    ) : (
                        post.isPinned && (
                            <span className="flex h-8 w-8 items-center justify-center text-primary" aria-label={t('pinned')} title={t('pinned')}>
                                <Pin className="h-4 w-4" strokeWidth={1.8} />
                            </span>
                        )
                    )}
                    {pinError && <p className="absolute top-full right-0 mt-1 w-48 text-right text-xs text-destructive">{pinError}</p>}
                    {(canEditPost || canDeletePost || canReportPost || canReportRole) && (
                        <PostActionsMenu
                            deleteLabel={canDeletePost ? t('deletePost') : undefined}
                            disabled={deletePost.isPending}
                            isDeleting={deletePost.isPending}
                            moreLabel={t('moreOptions')}
                            onDeleteAction={canDeletePost ? handleDeleteRequest : undefined}
                            editLabel={canEditPost ? t('editPost') : undefined}
                            onEditAction={canEditPost ? handleEditRequest : undefined}
                            reportLabel={t('reportPost')}
                            onReportAction={canReportPost ? handleOpenReport : undefined}
                            reportRoleLabel={canReportRole ? tRoles('reportRole') : undefined}
                            onReportRoleAction={canReportRole ? handleOpenRoleReport : undefined}
                        />
                    )}
                </div>
            </div>

            {/* Post text */}
            {post.content && (
                <div className="px-4 pb-3">
                    <p className={cn('leading-relaxed text-ink', isAnnouncement ? 'text-base font-medium' : 'text-sm')}>
                        {translation.isShowingTranslation ? translation.translatedText : post.content}
                    </p>
                    {translation.canTranslate && <TranslateToggle translation={translation} />}
                </div>
            )}

            {/* Post media */}
            {media.length === 1 && (
                <button
                    type="button"
                    onClick={handleOpenSingleMedia}
                    onContextMenu={preventMediaContextMenu}
                    aria-label={t('viewMedia', { name: authorName })}
                    className="relative block aspect-4/3 w-full overflow-hidden bg-surface-muted"
                >
                    <MediaThumbnail
                        src={media[0].mediaUrl}
                        mediaType={media[0].mediaType}
                        status={media[0].status}
                        thumbnailUrl={media[0].thumbnailUrl}
                        alt={t('mediaBy', { name: authorName })}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 680px"
                        loading={isLcpCandidate ? 'eager' : 'lazy'}
                    />
                </button>
            )}
            {media.length > 1 && (
                <div className="grid grid-cols-2 gap-0.5 bg-surface-muted">
                    {media.slice(0, 4).map((item, i) => (
                        <button
                            type="button"
                            key={item.id}
                            onClick={handleMediaClick}
                            onContextMenu={preventMediaContextMenu}
                            data-index={i}
                            aria-label={t('viewMediaAt', { index: i + 1, count: media.length, name: authorName })}
                            className={cn('relative block aspect-square overflow-hidden', media.length === 3 && i === 2 && 'col-span-2 aspect-[2/1]')}
                        >
                            <MediaThumbnail
                                src={item.mediaUrl}
                                mediaType={item.mediaType}
                                status={item.status}
                                thumbnailUrl={item.thumbnailUrl}
                                alt={t('mediaBy', { name: authorName })}
                                fill
                                className="object-cover"
                                sizes={media.length === 3 && i === 2 ? '(max-width: 768px) 100vw, 680px' : '(max-width: 768px) 50vw, 340px'}
                                loading={isLcpCandidate && i === 0 ? 'eager' : 'lazy'}
                            />
                            {i === 3 && media.length > 4 && (
                                <div className="absolute inset-0 flex items-center justify-center bg-ink/50 text-lg font-semibold text-white">
                                    +{media.length - 4}
                                </div>
                            )}
                        </button>
                    ))}
                </div>
            )}

            {/* Engagement actions */}
            <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                    <PostReactionPicker post={post} disabled={!canWrite} />
                    <button
                        type="button"
                        onClick={showCommentLink ? openPost : undefined}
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
                        onClick={showCommentLink ? openPost : undefined}
                        className="flex min-h-10 items-center rounded-full px-1.5 py-2 transition-[opacity,scale] hover:opacity-80 active:scale-[0.97]"
                        aria-label={t('openReactions')}
                    >
                        <ReactionSummary counts={post.reactionCounts} reactionTypes={reactionTypes} />
                    </button>
                )}
            </div>

            {/* Comment preview */}
            {hasComments && (
                <div
                    className={cn(
                        'rounded-b-[inherit] border-t border-border/50 bg-[#f8f8f8] px-4 pt-3 pb-4',
                        endsPage && 'max-md:pb-[calc(1rem+var(--tab-bar-h)+var(--overview-fab-room,0px))]',
                    )}
                >
                    <CommentsList comments={post.recentComments} compact />
                    {post.commentCount > post.recentComments.length && (
                        <button
                            type="button"
                            onClick={showCommentLink ? openPost : undefined}
                            className="mt-2 text-[12px] font-medium text-ink-muted transition-colors hover:text-ink"
                        >
                            {t('viewAllComments', { count: post.commentCount })}
                        </button>
                    )}
                </div>
            )}

            {/* Fullscreen media viewer */}
            {selectedMediaIndex !== null && (
                <PostMediaViewer
                    post={post}
                    media={media}
                    initialIndex={selectedMediaIndex}
                    alt={t('mediaBy', { name: authorName })}
                    onCloseAction={closeMediaViewer}
                />
            )}

            {/* Confirm delete */}
            <ConfirmActionModal
                open={confirmDeleteOpen}
                onCloseAction={handleCloseDeleteConfirm}
                onConfirmAction={handleConfirmDelete}
                title={t('deletePostConfirmTitle')}
                body={
                    <>
                        {t('deletePostConfirmBody')}
                        {deleteError && <span className="mt-1 block text-destructive">{deleteError}</span>}
                    </>
                }
                confirmLabel={t('deletePost')}
                cancelLabel={t('cancel')}
                isConfirming={deletePost.isPending}
            />

            {/* Edit post */}
            {editOpen && <EditPostModal post={post} open={editOpen} onCloseAction={handleCloseEdit} />}

            {/* Report post */}
            {reportOpen && (
                <ReportTargetModal
                    open
                    eventId={post.eventId}
                    targetType="POST"
                    targetId={post.id}
                    targetName={authorName}
                    onCloseAction={handleCloseReport}
                />
            )}

            {/* Report role */}
            {roleReportOpen && post.author && (
                <ReportTargetModal
                    open
                    eventId={post.eventId}
                    targetType="MEMBER"
                    targetId={post.author.memberId}
                    targetName={authorName}
                    variant="role"
                    onCloseAction={handleCloseRoleReport}
                />
            )}
        </article>
    );
}
