import { useTranslations } from 'next-intl';

import { SiteGradient, SiteSectionHead } from '@/components/site/shared/SiteSectionHead';
import { CommentsCard } from '@/components/site/socialFeed/CommentsCard';
import { PostsCard } from '@/components/site/socialFeed/PostsCard';
import { PrivateCard } from '@/components/site/socialFeed/PrivateCard';
import { ReactionsCard } from '@/components/site/socialFeed/ReactionsCard';
import { RepostCard } from '@/components/site/socialFeed/RepostCard';
import { StoriesCard } from '@/components/site/socialFeed/StoriesCard';

// What guests do in the feed.
export function FeedSection() {
    const t = useTranslations('SiteSocialFeed.feed');

    return (
        <section
            className="mx-auto my-0 w-full px-0 pt-5 pb-16 min-[901px]:w-[min(1048px,100%_-_32px)] min-[901px]:px-0 min-[901px]:pt-9 min-[901px]:pb-22.5"
            id="feed"
        >
            {/* Heading */}
            <SiteSectionHead intro={t('intro')} size="product" title={t.rich('title', { g: (chunks) => <SiteGradient>{chunks}</SiteGradient> })} />
            {/* Posts, stories, reactions, comments */}
            <div className="mx-3 my-0 grid gap-3.5 min-[901px]:m-0 min-[901px]:grid-cols-2 min-[901px]:gap-4.5">
                <PostsCard />
                <StoriesCard />
                <ReactionsCard />
                <CommentsCard />
            </div>
            {/* Private, and reposts */}
            <div className="mx-3 mt-3.5 mb-0 grid grid-cols-1 gap-3.5 min-[901px]:mx-0 min-[901px]:mt-4.5 min-[901px]:mb-0 min-[901px]:gap-4.5">
                <PrivateCard />
                <RepostCard />
            </div>
        </section>
    );
}
