import { type ReactNode, useMemo } from 'react';

import { SectionEffectLayer } from '@/components/saveMyDate/invitation/effects/SectionEffectLayer';
import { SectionTransition } from '@/components/saveMyDate/invitation/effects/SectionTransition';
import { PhotoTextTint } from '@/components/saveMyDate/invitation/PhotoTextTint';
import { FeedScheduleLookContext } from '@/hooks/useFeedScheduleLookContext';
import { feedScheduleLook } from '@/lib/feedScheduleLook';
import { type RenderContext, sectionPhotoTint, sectionShell } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';

// bare: no background of its own, so the page shows behind it. band: the theme's transition art on its edge. endLine: the
// invitation's closing line, on its last section.
type FeedBlockShellProps = {
    section: InvitationSection;
    index: number;
    ctx: RenderContext;
    bare?: boolean;
    band?: boolean;
    endLine?: ReactNode;
    children: ReactNode;
};

// A feed block in its invitation style: background, effect and transition art around today's block.
export function FeedBlockShell({ section, index, ctx, bare = false, band = true, endLine, children }: FeedBlockShellProps) {
    // A block can still draw nothing: an RSVP that failed to load, or one whose code is on its way.
    const hidesEmpty = section.type !== 'feedCover';
    const shell = sectionShell(section, index, ctx);
    // Only a new event's invitation draws the theme's picture behind a feed block.
    const photoTint = ctx.themeLook && sectionPhotoTint(section, index, ctx);
    const scheduleLook = useMemo(() => feedScheduleLook(section, index, ctx), [section, index, ctx]);

    return (
        <section
            className={`${shell.className} feed-block${hidesEmpty ? 'feed-block-hides-empty' : ''}`}
            style={bare ? { ...shell.style, background: undefined } : shell.style}
            data-section-id={section.id}
        >
            {/* Background effect */}
            {shell.effect && (
                <SectionEffectLayer
                    effect={shell.effect}
                    backgroundStyle={shell.effectBackground.style}
                    hasThemeImage={shell.effectBackground.hasThemeImage}
                />
            )}

            {/* Photo tint */}
            {photoTint && <PhotoTextTint {...photoTint} />}

            {/* Content */}
            <div className={cn('relative', photoTint && 'z-2', ctx.themeLook && 'mx-auto w-full max-w-[760px]')}>
                <FeedScheduleLookContext.Provider value={scheduleLook}>{children}</FeedScheduleLookContext.Provider>
            </div>

            {/* Closing line */}
            {endLine && <div className="section-end-line">{endLine}</div>}

            {/* Transition art */}
            {band && shell.transition && <SectionTransition art={shell.transition} />}
        </section>
    );
}
