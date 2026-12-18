import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CommentResponseDto } from '@/lib/api/types';
import type { CommentThread } from '@/lib/comments';

import { CommentThreadItem } from './CommentThreadItem';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/hooks/useMemberAvatarUrl', () => ({ useMemberAvatarUrl: () => () => null }));
vi.mock('@/components/feed/post/CommentActionsMenu', () => ({ CommentActionsMenu: () => null }));
vi.mock('@/components/memberRoles/AuthorRoleChip', () => ({ AuthorRoleChip: () => null }));

const offered = vi.hoisted(() => ({ ids: new Set<string>() }));
vi.mock('@/hooks/useContentTranslation', () => ({
    useContentTranslation: ({ id, text }: { id: string; text: string | null }) => ({
        canTranslate: offered.ids.has(id),
        isShowingTranslation: false,
        translatedText: null,
        displayText: text ?? '',
        isPending: false,
        error: false,
        isUnavailable: false,
        toggle: () => {},
    }),
}));

function comment(id: string, content: string): CommentResponseDto {
    return {
        id,
        postId: 'p1',
        parentCommentId: null,
        authorMemberId: 'm1',
        author: null,
        content,
        createdAt: '2026-06-15T11:00:00Z',
        updatedAt: '2026-06-15T11:00:00Z',
        deletedAt: null,
    };
}

const noop = () => {};

afterEach(() => {
    cleanup();
    offered.ids.clear();
});

describe('CommentThreadItem', () => {
    it('shows Translate next to Reply only on the comment the hook offers it for', () => {
        offered.ids.add('c1');
        const thread: CommentThread = { comment: comment('c1', 'Να ζήσετε!'), replies: [comment('r1', 'Thanks!')] };

        render(<CommentThreadItem thread={thread} onReply={noop} isExpanded onToggleReplies={noop} />);

        expect(screen.getAllByRole('button', { name: 'translate' })).toHaveLength(1);
    });

    it('offers Translate on a reply too', () => {
        offered.ids.add('r1');
        const thread: CommentThread = { comment: comment('c1', 'Thanks!'), replies: [comment('r1', 'Να ζήσετε!')] };

        render(<CommentThreadItem thread={thread} onReply={noop} isExpanded onToggleReplies={noop} />);

        expect(screen.getAllByRole('button', { name: 'translate' })).toHaveLength(1);
    });

    it('offers Translate even where replying is off', () => {
        offered.ids.add('c1');
        const thread: CommentThread = { comment: comment('c1', 'Να ζήσετε!'), replies: [] };

        render(<CommentThreadItem thread={thread} isExpanded={false} onToggleReplies={noop} />);

        expect(screen.getByRole('button', { name: 'translate' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'reply' })).not.toBeInTheDocument();
    });
});
