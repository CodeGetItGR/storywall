'use client';

import { ReplyCard, type ReplyCardCopy } from '@/components/site/home/ReplyCard';
import { SceneArt } from '@/components/site/home/SceneArt';
import { SceneCard } from '@/components/site/home/SceneCard';
import { SceneMove, ScenePieces } from '@/components/site/home/ScenePieces';
import { SongCard, type SongCardCopy } from '@/components/site/home/SongCard';
import { Appear } from '@/components/site/shared/motion/Appear';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import { SitePhone, type SiteScreen } from '@/components/site/shared/SitePhone';
import {
    COMBO_BEHIND,
    COMBO_CLICK,
    COMBO_FLASH,
    COMBO_FRONT,
    COMBO_LEFT_IN,
    COMBO_LEFT_NUDGE,
    COMBO_PLUS_IN,
    COMBO_PLUS_PULSE,
    COMBO_REPLY_NUDGE,
    COMBO_REPLY_POP,
    COMBO_RIGHT_IN,
    COMBO_RIGHT_NUDGE,
    COMBO_SONG_NUDGE,
    COMBO_SONG_POP,
} from '@/lib/site/home/comboScene';
import { SCENE_PHONE_SIZES } from '@/lib/site/home/scene';
import { cn } from '@/lib/utils';

const FLASH = 'rounded-full bg-[radial-gradient(circle,rgba(255,190,120,.95)_30%,rgba(255,120,120,.5)_60%,rgba(255,120,120,0)_72%)]';

type ComboSceneProps = {
    copy: { feedAlt: string; invitationAlt: string; reply: ReplyCardCopy; song: SongCardCopy };
    screens: { feed: SiteScreen; invitation: SiteScreen };
};

// The invitation and the feed click together over a plus, and everything else gathers around them.
export function ComboScene({ copy, screens }: ComboSceneProps) {
    return (
        <SiteMotion className="relative aspect-[1258/1146] w-full">
            <ScenePieces pieces={COMBO_BEHIND} />
            <SceneCard at={[87.06, 49.85, 12.96]} loop={COMBO_SONG_NUDGE} pop={COMBO_SONG_POP} tilt={33}>
                <SongCard copy={copy.song} />
            </SceneCard>
            {/* The feed */}
            <div className="absolute top-[15.81%] left-[51.97%] w-[33.09%]">
                <SceneMove loop={COMBO_RIGHT_NUDGE} origin="36% 97%" pop={COMBO_RIGHT_IN}>
                    <SitePhone alt={copy.feedAlt} className="w-full rotate-[8.2deg]" screen={screens.feed} sizes={SCENE_PHONE_SIZES} />
                </SceneMove>
            </div>
            <SceneCard at={[52.72, 37.3, 16.12]} loop={COMBO_REPLY_NUDGE} pop={COMBO_REPLY_POP} tilt={-8.6}>
                <ReplyCard copy={copy.reply} />
            </SceneCard>
            {/* The invitation */}
            <div className="absolute top-[15.5%] left-[12.8%] w-[33.15%]">
                <SceneMove loop={COMBO_LEFT_NUDGE} origin="51% 97%" pop={COMBO_LEFT_IN}>
                    <SitePhone alt={copy.invitationAlt} className="w-full rotate-[-8.2deg]" screen={screens.invitation} sizes={SCENE_PHONE_SIZES} />
                </SceneMove>
            </div>
            {/* The plus, and its flash */}
            <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[23.56%] left-[48.967%] block aspect-square w-[12.083%] -translate-1/2"
            >
                <Appear as="span" className={cn('absolute inset-0 block', FLASH)} move={COMBO_CLICK} />
                <Loop as="span" className={cn('absolute inset-0 block', FLASH)} move={COMBO_FLASH} />
            </span>
            <span aria-hidden="true" className="pointer-events-none absolute top-[10.908%] left-[37.599%] block w-[22.814%]">
                <SceneMove loop={COMBO_PLUS_PULSE} origin="47.5% 50.5%" pop={COMBO_PLUS_IN}>
                    <SceneArt art="combo-plus" />
                </SceneMove>
            </span>
            <ScenePieces pieces={COMBO_FRONT} />
        </SiteMotion>
    );
}
