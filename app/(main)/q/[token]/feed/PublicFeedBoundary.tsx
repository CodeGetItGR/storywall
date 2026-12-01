'use client';

import { useTranslations } from 'next-intl';

import { FeedPageSkeleton } from '@/components/feed/FeedPageSkeleton';
import { InviteTerminalState } from '@/components/invite/InviteTerminalState';
import { PublicFeedPage } from '@/components/publicFeed/PublicFeedPage';
import { usePublicFeedPage } from '@/hooks/usePublicFeedPage';

export default function PublicFeedBoundary({ token }: { token: string }) {
    const t = useTranslations('QrCodePage');
    const page = usePublicFeedPage(token);

    if (page.kind === 'loading') return <FeedPageSkeleton header="hidden" />;
    if (page.kind === 'closed') return <InviteTerminalState title={t(`${page.copyKey}.title`)} description={t(`${page.copyKey}.description`)} />;

    return <PublicFeedPage token={token} feed={page.feed} resolution={page.resolution} inviteToken={page.inviteToken} />;
}
