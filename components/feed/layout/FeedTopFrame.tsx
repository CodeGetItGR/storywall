import { Fragment, type ReactNode } from 'react';

import { FeedTextColor } from '@/components/feed/layout/FeedTextColor';
import { PageEndLine } from '@/components/feed/layout/PageEndLine';
import { FeedCoverFrameContext, type FeedCoverFrameTools } from '@/hooks/useFeedCoverFrameContext';
import type { FeedTopView } from '@/hooks/useFeedTop';
import type { GraduatePhotoTool } from '@/lib/feedGraduates';
import { lastDrawnSection } from '@/lib/feedLayout';
import type { FeedPageMode } from '@/lib/feedMode';
import { coverFrame } from '@/lib/feedThemeFrame';
import { type FeedTopArt, feedTopArt } from '@/lib/feedTopArt';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';

// What edit mode adds to a Graduation event's cover (KAN-306): the first graduate's add and the photo tools on the top.
export type FeedCoverTools = {
    onAddGraduate?: () => void;
    graduatePhotoTool?: GraduatePhotoTool;
    // The theme's frame on the cover (KAN-329): move and zoom the photo, add the cover photo.
    frame?: FeedCoverFrameTools;
};

// What a cover drawn by a function is given besides the art and its block: the top's render context (the graduates'
// photos are among its media) and edit mode's tools.
export type FeedCoverTop = FeedCoverTools & { ctx: RenderContext };

export type FeedTopProps = {
    view: FeedTopView;
    // Which mode is on screen; 'single' (no Save my date) is the one page with everything.
    mode?: FeedPageMode;
    // The date + place row, under the stories: Social Feed and the plain feed (KAN-344), and every mode signed out.
    dateRow?: ReactNode;
    // The countdown and quick actions, under the cover on Social Feed and the plain feed (FeedTopBar).
    bar?: ReactNode;
    // A Graduation event's date + place row with its buttons (KAN-306), given the layout's cover block and the top's
    // context; null when the graduates don't take the top. It takes the date row's place, in both modes.
    graduatesRow?: (coverSection: InvitationSection, ctx: RenderContext) => ReactNode;
    // A function is given the theme's top illustration in the invitation (null elsewhere), the layout's cover block
    // and the top's context.
    cover: ReactNode | ((topArt: FeedTopArt | null, coverSection: InvitationSection, top: FeedCoverTop) => ReactNode);
    // Over the top of the invitation's cover: the Edit pencil and the switch (FeedInvitationTopRow).
    coverRow?: ReactNode;
    // Edit mode's tools on the cover, passed to a cover drawn by a function.
    coverTools?: FeedCoverTools;
    stories: ReactNode;
    // null when today's rules don't ask this member to reply.
    rsvp: ReactNode | null;
    // What a feed module block draws (plan 7c). Without it, module blocks draw nothing.
    moduleBlock?: (section: InvitationSection) => ReactNode;
    // The line the invitation ends with (InvitationFooter): part of its last section, on that section's own background.
    endLine?: ReactNode;
    // Draws one of Feed mode's sections (FeedModeSection). Nothing passes it since KAN-344: Social Feed draws the photo
    // prompt between the posts, and Pinned photos are off (kept for business events).
    feedSection?: (section: InvitationSection) => ReactNode;
    // The signed-out page (KAN-246): the date row under the cover in every mode, and the locks of members-only
    // sections, drawn after the block they followed (null: before the first one).
    signedOut?: boolean;
    locked?: (after: string | null) => ReactNode;
    // How the guest came, for the curtain of a design made of files. seenAs: what this device remembers the event by, when
    // the page draws it with an id of its own. isLinked: by a link to one part of the page.
    arrival?: { seenAs?: string | null; isLinked?: boolean };
};

// How the frame draws its pieces: plainly, or in the invitation look (FeedLookTop).
export type FeedTopParts = {
    // One of the feed's own blocks. endLine: the invitation's closing line, on its last section.
    block: (section: InvitationSection, content: ReactNode, endLine?: ReactNode) => ReactNode;
    // What the cover block holds.
    cover: (section: InvitationSection, content: ReactNode) => ReactNode;
    // Today's markup that is not a block: stories.
    native: (content: ReactNode) => ReactNode;
    // A Save my date block.
    invitation: (section: InvitationSection, endLine?: ReactNode) => ReactNode;
    // One of Feed mode's sections: the app's own look, on the page.
    feed: (section: InvitationSection, content: ReactNode) => ReactNode;
};

// The plain feed: today's markup with nothing around it. Its layout holds only the feed's own blocks.
export const PLAIN_PARTS: FeedTopParts = {
    block: (section, content, endLine) => (
        <Fragment key={section.id}>
            {content}
            {endLine && <PageEndLine>{endLine}</PageEndLine>}
        </Fragment>
    ),
    cover: (_, content) => content,
    native: (content) => content,
    invitation: () => null,
    // A box ☰ can scroll to (KAN-320).
    feed: (section, content) => (
        <div key={section.id} data-section-id={section.id}>
            {content}
        </div>
    ),
};

// The top of the feed in its fixed frame. Invitation: cover, the host's blocks (RSVP among them on Save my
// date), RSVP last otherwise. Social Feed: cover, the bar, stories, the date row, feed sections (posts follow on the
// page). One page: everything, nothing folded, the feed sections last.
export function FeedTopFrame({
    view,
    mode = 'single',
    dateRow,
    bar,
    graduatesRow,
    cover,
    coverRow,
    coverTools,
    stories,
    rsvp,
    moduleBlock,
    endLine,
    feedSection,
    signedOut = false,
    locked,
    parts,
}: FeedTopProps & { parts: FeedTopParts }) {
    const { frame } = view;
    const invitation = mode !== 'feed';
    const graduatesDateRow = graduatesRow?.(frame.cover, view.ctx) ?? null;
    const coverContent =
        typeof cover === 'function'
            ? cover(mode === 'invitation' ? feedTopArt(view.ctx) : null, frame.cover, { ...coverTools, ctx: view.ctx })
            : cover;
    // The theme's frame takes the banner's place in Invitation mode (KAN-329).
    const coverFrameElement = mode === 'invitation' ? coverFrame(frame.cover, view.ctx) : null;
    const framed = coverFrameElement && { element: coverFrameElement, cover: frame.cover, ctx: view.ctx, tools: coverTools?.frame };
    // The closing line goes in the last section that draws something; in the cover when none does, unless the graduates
    // follow it.
    const drawsBlock = (section: InvitationSection) => {
        if (section.type === 'feedRsvp') return Boolean(rsvp);
        return section.type !== 'feedModule' || Boolean(moduleBlock?.(section));
    };
    const closing = mode === 'invitation' ? endLine : null;
    const endsWith = closing ? (lastDrawnSection(frame, drawsBlock) ?? (graduatesDateRow ? null : frame.cover)) : null;
    const endLineOf = (section: InvitationSection) => (section === endsWith ? closing : null);
    // RSVP is in the middle on Save my date (lib/feedLayout feedFrame); it draws only while today's rules ask.
    const drawMiddle = (section: InvitationSection) => {
        if (section.type === 'feedRsvp') return rsvp ? parts.block(section, rsvp, endLineOf(section)) : null;
        if (section.type === 'feedModule') return moduleBlock ? parts.block(section, moduleBlock(section), endLineOf(section)) : null;
        return parts.invitation(section, endLineOf(section));
    };
    // A lock is the app's own markup, drawn on the page like the switch.
    const lockAt = (after: string | null) => {
        const content = locked?.(after);
        return content ? parts.native(content) : null;
    };
    const middle = frame.middle.map((section) => (
        <Fragment key={section.id}>
            {drawMiddle(section)}
            {lockAt(section.id)}
        </Fragment>
    ));

    const feed = feedSection && frame.feed.map((section) => parts.feed(section, <FeedTextColor section={section}>{feedSection(section)}</FeedTextColor>));

    return (
        <>
            {/* Cover */}
            {parts.block(
                frame.cover,
                // The invitation's cover keeps its own top margin inside, so no strip of the page shows above it.
                <div className={cn(mode === 'invitation' && 'group/cover relative flow-root')}>
                    {/* Edit pencil and mode switch */}
                    {mode === 'invitation' && coverRow}
                    <FeedCoverFrameContext.Provider value={framed}>
                        {parts.cover(frame.cover, <FeedTextColor section={frame.cover}>{coverContent}</FeedTextColor>)}
                    </FeedCoverFrameContext.Provider>
                </div>,
                endLineOf(frame.cover),
            )}

            {/* Countdown and quick actions */}
            {mode !== 'invitation' && bar && parts.native(<FeedTextColor section={frame.cover}>{bar}</FeedTextColor>)}

            {/* Stories */}
            {mode !== 'invitation' && stories && parts.native(stories)}

            {/* Date and place: in the cover's text colour, right under it where there are no stories */}
            {graduatesDateRow
                ? parts.native(<FeedTextColor section={frame.cover}>{graduatesDateRow}</FeedTextColor>)
                : (mode !== 'invitation' || signedOut) && dateRow && parts.native(<FeedTextColor section={frame.cover}>{dateRow}</FeedTextColor>)}

            {/* Closing line, under the graduates with no section after them */}
            {closing &&
                !endsWith &&
                parts.native(
                    <FeedTextColor section={frame.cover}>
                        <PageEndLine>{closing}</PageEndLine>
                    </FeedTextColor>,
                )}

            {/* Feed sections: under the date row in Feed mode */}
            {mode === 'feed' && feed}

            {/* Invitation sections, and the locks of members-only ones */}
            {invitation && lockAt(null)}
            {invitation && middle}

            {/* RSVP */}
            {invitation && frame.rsvp && rsvp && parts.block(frame.rsvp, rsvp, endLineOf(frame.rsvp))}

            {/* Feed sections: right above the posts on the one page */}
            {mode === 'single' && feed}
        </>
    );
}
