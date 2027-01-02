'use client';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { ScenePhone } from '@/components/site/home/ScenePhone';
import { ScenePieces } from '@/components/site/home/ScenePieces';
import { SceneScreen } from '@/components/site/home/SceneScreen';
import { type Wish, WishInBook, WishListed, WishWriting } from '@/components/site/home/WishCards';
import { WishDrawings } from '@/components/site/home/WishDrawings';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import type { SiteScreen } from '@/components/site/shared/SitePhone';
import { HOME_ART } from '@/lib/site/home/art';
import { WISH_COUNTS, WISH_ICONS, WISH_LIST } from '@/lib/site/home/wishScene';

type WishSceneProps = {
    copy: { bookAlt: string; now: string; page: string; phoneAlt: string; wishes: readonly Wish[]; writing: string };
    screen: SiteScreen;
};

const COUNTS = ['20', '21', '22'];

// Two guests write a wish on the phone. Each one flies to the book, and the four icons show how it is kept.
export function WishScene({ copy, screen }: WishSceneProps) {
    return (
        <SiteMotion className="[container-type:inline-size] relative aspect-[843/1087] w-full">
            {/* Book */}
            <div className="absolute top-[-6.164%] left-[-14.472%] w-[121.352%]">
                <ProtectedImage
                    alt={copy.bookAlt}
                    className="h-auto w-full max-w-none"
                    sizes="(min-width: 901px) 585px, calc(121.4vw - 78px)"
                    src="/site/home/wish-book.webp"
                    {...HOME_ART['wish-book']}
                />
            </div>
            <div aria-hidden="true">
                {copy.wishes.map((wish, index) => (
                    <WishInBook index={index} key={wish.name} wish={wish} />
                ))}
            </div>
            {/* Phone */}
            <ScenePhone alt={copy.phoneAlt} at={[17, 30.49, 38.14]} screen={screen}>
                {/* The wishes, moving down as a new one lands on top */}
                <div className="absolute inset-x-0 top-[71.007%] bottom-0 overflow-hidden bg-white">
                    <Loop className="absolute inset-0" move={WISH_LIST}>
                        <div className="absolute inset-0 overflow-hidden">
                            <SceneScreen className="-mt-[148.205%]" screen={screen} />
                        </div>
                        {copy.wishes.map((wish, index) => (
                            <WishListed index={index} key={wish.name} now={copy.now} wish={wish} />
                        ))}
                    </Loop>
                </div>
                {/* How many there are */}
                <span className="absolute top-[68.05%] left-[3.8%] block h-[2.7%] w-[4.4%] bg-white">
                    {COUNTS.map((count, index) => (
                        <Loop
                            as="span"
                            className="absolute inset-0 grid place-items-center text-[3.05cqw] leading-none text-[#b9b2ab]"
                            key={count}
                            move={WISH_COUNTS[index]}
                        >
                            {count}
                        </Loop>
                    ))}
                </span>
            </ScenePhone>
            {/* Ways to keep them */}
            <ScenePieces pieces={WISH_ICONS} />
            <div aria-hidden="true">
                <WishDrawings page={copy.page} />
            </div>
            {/* The wishes being written */}
            <div aria-hidden="true">
                {copy.wishes.map((wish, index) => (
                    <WishWriting index={index} key={wish.name} wish={wish} writing={copy.writing} />
                ))}
            </div>
        </SiteMotion>
    );
}
