'use client';

import { ReplyCard, type ReplyCardCopy } from '@/components/site/home/ReplyCard';
import { SceneCard } from '@/components/site/home/SceneCard';
import { ScenePhone } from '@/components/site/home/ScenePhone';
import { ScenePieces } from '@/components/site/home/ScenePieces';
import { SceneScreen } from '@/components/site/home/SceneScreen';
import { SongCard, type SongCardCopy } from '@/components/site/home/SongCard';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import type { SiteScreen } from '@/components/site/shared/SitePhone';
import {
    FEED_FRONT,
    FEED_HEARTS,
    FEED_MIDDLE,
    FEED_NEW_PILL,
    FEED_POSTS,
    FEED_REPLY_NUDGE,
    FEED_REPLY_POP,
    FEED_ROW,
    FEED_SCROLL,
    FEED_SONG_NUDGE,
    FEED_SONG_POP,
} from '@/lib/site/home/feedScene';

type FeedSceneProps = {
    copy: { feedAlt: string; newPost: string; postAlt: string; reply: ReplyCardCopy; song: SongCardCopy };
    screens: { bar: SiteScreen; feed: SiteScreen; newPost: SiteScreen; post: SiteScreen; strip: SiteScreen };
};

// A wedding's feed on a phone, where a new post arrives, and a post on a second one, where hearts do.
export function FeedScene({ copy, screens }: FeedSceneProps) {
    return (
        <SiteMotion className="relative aspect-[981/959] w-full">
            <ScenePieces pieces={[FEED_ROW]} />
            {/* The post */}
            <ScenePhone alt={copy.postAlt} at={[44.39, 4.65, 39.52]} screen={screens.post}>
                {FEED_HEARTS.map((move, index) => (
                    <Loop as="span" className="absolute top-[51%] block w-[6cqw]" key={index} move={move} style={{ left: `${83 + index * 6}%` }}>
                        <svg className="block w-full fill-[#f4455f]" viewBox="0 0 24 24">
                            <path d="M12 21C5 15.5 2 12 2 8.2A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 10 2.2C22 12 19 15.5 12 21z" />
                        </svg>
                    </Loop>
                ))}
            </ScenePhone>
            <ScenePieces pieces={FEED_MIDDLE} />
            {/* The feed, from under its header down to its bar */}
            <ScenePhone alt={copy.feedAlt} at={[11.95, 0.1, 43.38]} screen={screens.feed}>
                <div className="absolute inset-x-0 top-[8.354%] bottom-0 overflow-hidden bg-white">
                    <Loop className="absolute inset-0" move={FEED_SCROLL}>
                        <div className="h-[74.531%] overflow-hidden">
                            <SceneScreen className="-mt-[17.436%]" screen={screens.strip} />
                        </div>
                        <div className="relative h-full overflow-hidden bg-white">
                            <Loop className="absolute inset-x-0 top-[12.2cqw]" move={FEED_POSTS}>
                                <SceneScreen screen={screens.newPost} />
                            </Loop>
                            {/* "New post" */}
                            <Loop
                                as="span"
                                className="absolute top-[3.7cqw] left-[22%] flex h-[9.5cqw] w-[56%] items-center justify-center rounded-full bg-[linear-gradient(90deg,#f26c6e,#ffb347)] text-[4.6cqw] leading-none font-bold whitespace-nowrap text-white shadow-[0_1.2cqw_2.8cqw_-.5cqw_rgba(220,90,70,.6)]"
                                move={FEED_NEW_PILL}
                            >
                                {copy.newPost}
                            </Loop>
                        </div>
                    </Loop>
                </div>
                <SceneScreen className="absolute bottom-0 left-0" screen={screens.bar} />
            </ScenePhone>
            {/* Around them */}
            <SceneCard at={[83.93, 51.64, 18.75]} loop={FEED_SONG_NUDGE} pop={FEED_SONG_POP} tilt={-13.5}>
                <SongCard copy={copy.song} />
            </SceneCard>
            <SceneCard at={[65.78, 86.55, 18.23]} loop={FEED_REPLY_NUDGE} pop={FEED_REPLY_POP} tilt={-8.6}>
                <ReplyCard copy={copy.reply} />
            </SceneCard>
            <ScenePieces pieces={FEED_FRONT} />
        </SiteMotion>
    );
}
