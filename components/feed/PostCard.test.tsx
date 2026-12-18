import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { PostResponseDto } from '@/lib/api/types';

import { PostCard } from './PostCard';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/hooks/useAppConfig', () => ({ useAppConfig: () => ({ data: null }) }));
vi.mock('@/hooks/useApiErrorMessage', () => ({ useApiErrorMessage: () => () => 'error' }));
vi.mock('@/hooks/useContentAccess', () => ({ useContentAccess: () => ({ isLocked: () => false, isDemoBuilder: false }) }));
vi.mock('@/hooks/useCustomRoleReport', () => ({ useCustomRoleReport: () => false }));
vi.mock('@/hooks/useMemberAvatarUrl', () => ({ useMemberAvatarUrl: () => () => null }));
vi.mock('@/hooks/usePostModal', () => ({ openPostModal: vi.fn() }));
vi.mock('@/hooks/usePosts', () => ({
    useDeletePost: () => ({ isPending: false, mutateAsync: vi.fn() }),
    useUpdatePost: () => ({ isPending: false, mutateAsync: vi.fn() }),
}));
const viewer = vi.hoisted(() => ({ member: null as { id: string } | null, isHost: false }));
vi.mock('@/providers/EventProvider', () => ({
    useActiveEvent: () => ({ status: 'ACTIVE', eventType: 'WEDDING' }),
    useActiveMember: () => viewer.member,
    useIsHost: () => viewer.isHost,
}));
vi.mock('@/components/feed/post/PostActionsMenu', () => ({
    PostActionsMenu: ({ editLabel, deleteLabel }: { editLabel?: string; deleteLabel?: string }) => (
        <div>
            {editLabel && <span>{editLabel}</span>}
            {deleteLabel && <span>{deleteLabel}</span>}
        </div>
    ),
}));
vi.mock('@/components/feed/post/PostReactionPicker', () => ({ PostReactionPicker: () => null }));
vi.mock('@/components/memberRoles/AuthorRoleChip', () => ({ AuthorRoleChip: () => null }));
const translation = vi.hoisted(() => ({
    state: {
        canTranslate: false,
        isShowingTranslation: false,
        translatedText: null as string | null,
        displayText: 'Να ζήσετε!',
        isPending: false,
        error: false,
        isUnavailable: false,
        toggle: () => {},
    },
}));
vi.mock('@/hooks/useContentTranslation', () => ({ useContentTranslation: () => translation.state }));

function post(type: PostResponseDto['type']): PostResponseDto {
    return {
        id: 'p1',
        eventId: 'e1',
        type,
        content: 'The ceremony starts at 18:00.',
        isPinned: false,
        createdAt: new Date().toISOString(),
        authorMemberId: 'm1',
        author: { memberId: 'm1', displayName: 'Maria', role: 'MEMBER' },
        media: [],
        reactionCount: 0,
        reactionCounts: {},
        commentCount: 0,
        recentComments: [],
    } as unknown as PostResponseDto;
}

describe('PostCard announcement', () => {
    afterEach(() => {
        cleanup();
        viewer.member = null;
        viewer.isHost = false;
    });

    it('labels an announcement', () => {
        render(<PostCard post={post('ANNOUNCEMENT')} />);
        expect(screen.getByText('announcement')).toBeTruthy();
    });

    it('leaves a normal post unlabelled', () => {
        render(<PostCard post={post('TEXT')} />);
        expect(screen.queryByText('announcement')).toBeNull();
    });

    it('labels a sneak peek', () => {
        render(<PostCard post={{ ...post('SNEAK_PEEK'), isPinned: true }} />);
        expect(screen.getByText('sneakPeek')).toBeTruthy();
        expect(screen.queryByText('announcement')).toBeNull();
    });
});

describe('PostCard sneak peek actions', () => {
    afterEach(() => {
        cleanup();
        viewer.member = null;
        viewer.isHost = false;
    });

    it('lets its vendor neither edit nor delete it in the feed', () => {
        viewer.member = { id: 'm1' };
        render(<PostCard post={post('SNEAK_PEEK')} />);
        expect(screen.queryByText('editPost')).toBeNull();
        expect(screen.queryByText('deletePost')).toBeNull();
    });

    it('lets a host remove it but not edit it', () => {
        viewer.member = { id: 'h1' };
        viewer.isHost = true;
        render(<PostCard post={post('SNEAK_PEEK')} />);
        expect(screen.queryByText('editPost')).toBeNull();
        expect(screen.getByText('deletePost')).toBeTruthy();
    });

    it('still lets an author edit and delete a normal post', () => {
        viewer.member = { id: 'm1' };
        render(<PostCard post={post('TEXT')} />);
        expect(screen.getByText('editPost')).toBeTruthy();
        expect(screen.getByText('deletePost')).toBeTruthy();
    });
});

describe('PostCard corners', () => {
    afterEach(cleanup);

    const classes = (isFirst?: boolean) => {
        render(<PostCard post={post('TEXT')} isFirst={isFirst} />);
        return screen.getByRole('article').className.split(' ');
    };

    it('is square on phones and a rounded card of its own on desktop', () => {
        const names = classes();
        expect(names.some((name) => name.startsWith('rounded'))).toBe(false);
        expect(names).toEqual(expect.arrayContaining(['lg:mx-2', 'lg:my-4', 'lg:rounded-xl', 'lg:border']));
    });

    it('rounds the top of the first card on phones', () => {
        const names = classes(true);
        expect(names).toContain('rounded-t-xl');
        expect(names.some((name) => name.startsWith('rounded-b'))).toBe(false);
    });

    it('never clips, so menus and reactions can hang over the edge', () => {
        expect(classes(true).some((name) => name.startsWith('overflow'))).toBe(false);
    });
});

describe('PostCard at the end of the page', () => {
    afterEach(cleanup);

    it('leaves nothing below it: no line, margin or rounded bottom', () => {
        render(<PostCard post={post('TEXT')} endsPage />);
        const names = screen.getByRole('article').className.split(' ');
        expect(names).toEqual(expect.arrayContaining(['border-b-0', 'lg:mb-0', 'lg:rounded-b-none', 'lg:border-b-0']));
        expect(names.some((name) => name.startsWith('max-md:pb-'))).toBe(true);
    });

    it('lets its comments fill the room behind the tab bar', () => {
        const { container } = render(<PostCard post={{ ...post('TEXT'), commentCount: 1 }} endsPage />);
        expect(container.querySelector('article')?.className).not.toContain('max-md:pb-');
        expect(container.querySelector('article > div[class*="max-md:pb-"]')).not.toBeNull();
    });
});

describe('PostCard translation', () => {
    afterEach(() => {
        cleanup();
        translation.state = { ...translation.state, canTranslate: false, isShowingTranslation: false, translatedText: null, displayText: 'Να ζήσετε!' };
    });

    it('offers Translate only when the hook says so', () => {
        render(<PostCard post={{ ...post('TEXT'), content: 'Να ζήσετε!' }} />);
        expect(screen.queryByRole('button', { name: 'translate' })).not.toBeInTheDocument();
        cleanup();

        translation.state = { ...translation.state, canTranslate: true };
        render(<PostCard post={{ ...post('TEXT'), content: 'Να ζήσετε!' }} />);
        expect(screen.getByRole('button', { name: 'translate' })).toBeInTheDocument();
    });

    it('shows the translation in place of the text', () => {
        translation.state = { ...translation.state, canTranslate: true, isShowingTranslation: true, translatedText: 'Congratulations!', displayText: 'Congratulations!' };
        render(<PostCard post={{ ...post('TEXT'), content: 'Να ζήσετε!' }} />);

        expect(screen.getByText('Congratulations!')).toBeInTheDocument();
        expect(screen.queryByText('Να ζήσετε!')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'showOriginal' })).toBeInTheDocument();
    });
});
