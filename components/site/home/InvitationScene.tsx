'use client';

import { SceneArt } from '@/components/site/home/SceneArt';
import { ScenePhone } from '@/components/site/home/ScenePhone';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import type { SiteScreen } from '@/components/site/shared/SitePhone';
import { iconGlow, INVITATION_ICONS } from '@/lib/site/home/invitationScene';

type InvitationSceneProps = { baptism: SiteScreen; baptismAlt: string; wedding: SiteScreen; weddingAlt: string };

// Two invitations on phones, with the invitation's parts around them taking turns to light up.
export function InvitationScene({ baptism, baptismAlt, wedding, weddingAlt }: InvitationSceneProps) {
    return (
        <SiteMotion className="relative aspect-[967/1020] w-full">
            {/* Phones */}
            <ScenePhone alt={baptismAlt} at={[45.76, 10.3, 40.44]} screen={baptism} />
            <ScenePhone alt={weddingAlt} at={[13.36, 6.5, 44]} screen={wedding} />
            {/* Icons */}
            {INVITATION_ICONS.map(({ art, at: [left, top, width], delay, loop }) => (
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute block"
                    key={art}
                    style={{ left: `${left}%`, top: `${top}%`, width: `${width}%` }}
                >
                    <Loop as="span" className="relative block" move={loop}>
                        <Loop
                            as="span"
                            className="absolute -inset-[34%] block rounded-full bg-[radial-gradient(circle,rgba(255,160,90,.42)_0%,rgba(250,130,140,.2)_45%,rgba(255,160,90,0)_70%)]"
                            move={iconGlow(delay)}
                        />
                        <SceneArt art={art} className="relative" />
                        <Loop as="span" className="absolute inset-0 block saturate-[1.35]" move={iconGlow(delay)}>
                            <SceneArt art={art} />
                        </Loop>
                    </Loop>
                </span>
            ))}
        </SiteMotion>
    );
}
