import type { ReactNode } from 'react';

import { SectionEffectLayer } from '@/components/saveMyDate/invitation/effects/SectionEffectLayer';
import { SectionTransition } from '@/components/saveMyDate/invitation/effects/SectionTransition';
import { PhotoTextTint } from '@/components/saveMyDate/invitation/PhotoTextTint';
import { type RenderContext, sectionPhotoTint, sectionShell } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

// bare: no background of its own, so the page shows behind it.
type FeedBlockShellProps = { section: InvitationSection; index: number; ctx: RenderContext; bare?: boolean; children: ReactNode };

// A feed block in its invitation style: background, effect and transition art around today's block.
export function FeedBlockShell({ section, index, ctx, bare = false, children }: FeedBlockShellProps) {
    const shell = sectionShell(section, index, ctx);
    // Only a new event's invitation draws the theme's picture behind a feed block.
    const photoTint = ctx.themeLook && sectionPhotoTint(section, index, ctx);

    return (
        <section className={`${shell.className} feed-block`} style={bare ? { ...shell.style, background: undefined } : shell.style} data-section-id={section.id}>
            {/* Background effect */}
            {shell.effect && <SectionEffectLayer effect={shell.effect} backgroundStyle={shell.effectBackground.style} hasThemeImage={shell.effectBackground.hasThemeImage} />}

            {/* Photo tint */}
            {photoTint && <PhotoTextTint photos={photoTint.photos} textColor={photoTint.textColor} />}

            {/* Content */}
            <div className={photoTint ? 'relative z-2' : 'relative'}>{children}</div>

            {/* Transition art */}
            {shell.transition && <SectionTransition art={shell.transition} />}
        </section>
    );
}
