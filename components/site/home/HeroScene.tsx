'use client';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { HeroMenu, type HeroMenuCopy, HeroRing } from '@/components/site/home/HeroMenu';
import { SceneArt } from '@/components/site/home/SceneArt';
import { ScenePieces } from '@/components/site/home/ScenePieces';
import { SceneScreen } from '@/components/site/home/SceneScreen';
import { Appear } from '@/components/site/shared/motion/Appear';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import type { SiteScreen } from '@/components/site/shared/SitePhone';
import { HERO_BEHIND, HERO_FRONT, HERO_PHONE_IN, HERO_PHONE_SWAY, HERO_SCROLL } from '@/lib/site/home/heroScene';
import { SCENE_PHONE_SIZES } from '@/lib/site/home/scene';
import { cn } from '@/lib/utils';

// The scene is wider than the hero and hangs from its right side, on a phone a little inside it.
const SCENE_WIDTH = 'w-[max(100cqw,165.9cqh)] max-[900px]:right-auto max-[900px]:left-[calc((100cqw-max(100cqw,165.9cqh))*.92)]';
const SCENE_LIGHT =
    'radial-gradient(66.74% 110.71% at 37.67% 48.21%,rgb(251,236,216) 0%,rgb(252,236,210) 14.5%,rgb(253,234,203) 24.2%,rgb(254,232,196) 33.9%,rgb(254,229,188) 43.5%,rgb(254,226,180) 56.5%,rgb(254,225,172) 72.6%,rgb(253,222,164) 100%)';
// The screen as the drawn hand holds it. It is laid out at twice its size and drawn at half: a browser draws anything in
// perspective at the density of an old computer screen, which blurs it on a phone.
const SCREEN_TILT = 'perspective(max(100cqw,165.9cqh)) matrix3d(0.96479,-0.17830,-0.06492,0,0.27445,0.90257,0.17032,0,0,0,1,0,0,0,0,1) scale(.5)';

type HeroSceneProps = { alt: string; bar: SiteScreen; feed: SiteScreen; menu: HeroMenuCopy };

// The hand with the phone, its feed scrolling, and the reactions around it.
export function HeroScene({ alt, bar, feed, menu }: HeroSceneProps) {
    return (
        <SiteMotion className="[container-type:size] relative -mx-5 -mt-6.5 mb-5.5 h-121.75 overflow-hidden max-[900px]:order-first min-[901px]:absolute min-[901px]:inset-0 min-[901px]:m-0 min-[901px]:h-auto">
            <div className={cn('absolute top-1/2 right-0 aspect-[1858/1120] -translate-y-1/2', SCENE_WIDTH)} style={{ background: SCENE_LIGHT }}>
                {/* Behind the phone */}
                <ScenePieces eager pieces={HERO_BEHIND} />
                {/* Phone */}
                <Appear className="absolute inset-0" move={HERO_PHONE_IN} style={{ transformOrigin: '96% 82%' }}>
                    <Loop className="absolute inset-0" move={HERO_PHONE_SWAY} style={{ transformOrigin: '96% 82%' }}>
                        <span className="pointer-events-none absolute top-[8.929%] left-[52.906%] block w-[50.323%]">
                            <SceneArt eager priority art="hero-hand" />
                        </span>
                        {/* Its screen */}
                        <div className="absolute top-[9.821%] left-[57.535%] aspect-[549/738] w-[29.548%]">
                            <div
                                className="absolute top-[7.86%] left-[-1.352%] h-[192.552%] w-[128.234%] overflow-hidden rounded-[14%/6.94%] bg-white"
                                style={{ transform: SCREEN_TILT, transformOrigin: '0 0' }}
                            >
                                <Loop move={HERO_SCROLL}>
                                    <ProtectedImage
                                        priority
                                        alt={alt}
                                        className="h-auto w-full max-w-none"
                                        height={feed.height}
                                        sizes={SCENE_PHONE_SIZES}
                                        src={feed.src}
                                        width={feed.width}
                                    />
                                </Loop>
                                <SceneScreen eager className="absolute bottom-0 left-0" screen={bar} />
                                <HeroMenu copy={menu} />
                            </div>
                        </div>
                        <HeroRing />
                        <span className="pointer-events-none absolute top-[51.161%] left-[61.518%] block w-[4.682%]">
                            <SceneArt eager art="hero-thumb" />
                        </span>
                    </Loop>
                </Appear>
                {/* In front of the phone */}
                <ScenePieces eager pieces={HERO_FRONT} />
            </div>
        </SiteMotion>
    );
}
