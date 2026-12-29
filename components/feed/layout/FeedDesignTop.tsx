import * as Sentry from '@sentry/nextjs';
import { Fragment, type ReactElement, type ReactNode, useCallback, useEffect, useMemo } from 'react';

import { DesignCurtain } from '@/components/designs/DesignCurtain';
import { DESIGN_FONT_CLASSES } from '@/components/designs/designFonts';
import { DesignRoot } from '@/components/designs/DesignRoot';
import { AppSection } from '@/components/designs/feed/AppSection';
import { FeedDesignSection } from '@/components/designs/feed/FeedDesignSection';
import { FeedNative } from '@/components/feed/layout/FeedLook';
import { feedLookParts, FeedLookTop } from '@/components/feed/layout/FeedLookTop';
import type { FeedTopParts, FeedTopProps } from '@/components/feed/layout/FeedTopFrame';
import { useDesignCurtain } from '@/hooks/useDesignCurtain';
import { useDesignWords } from '@/hooks/useDesignWords';
import { useDrawnVersion } from '@/hooks/useDrawnVersion';
import { useEditableRenderContext } from '@/hooks/useEditableRenderContext';
import type { FeedTopDesign } from '@/hooks/useFeedTop';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { giveUpCurtain } from '@/lib/designs/curtainSeen';
import { type FeedDesign, readFeedDesign } from '@/lib/designs/feedDesign';
import { lookVars } from '@/lib/designs/styles';
import { FEED_BANDS_CLASS } from '@/lib/feedColumn';
import { feedTopArt } from '@/lib/feedTopArt';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';

// What edit mode adds to the page a guest sees.
export type FeedDesignEdit = {
    // The page's context with the editor's photo tools.
    ctx: RenderContext;
    // The app's own drawing of a section while it is edited, for one the design has no look for.
    parts: FeedTopParts;
    // The block's tools around a section, as on every other theme.
    wrap: (section: InvitationSection, drawn: ReactNode) => ReactNode;
    // What stands in the reply's place when there is none to show.
    noReply: ReactNode;
};

type FeedDesignTopProps = FeedTopProps & {
    // The host is editing it. Not while edit mode shows it as guests see it.
    edit?: FeedDesignEdit;
    // The same page in the app's own look, for a design that can't be drawn.
    fallback?: ReactElement;
};

// The invitation drawn with a design made of files (KAN-363). One that can't be read, or that breaks while it is drawn,
// never takes the page down: the guest gets everything in the app's own look, in the design's colours, and we hear of it.
export function FeedDesignTop({ fallback, ...props }: FeedDesignTopProps) {
    const saved = props.view.design;
    const { slug, pack, urls } = saved ?? {};
    const eventId = saved?.event.id;
    const design = useMemo(() => (slug && urls ? readFeedDesign(slug, pack, urls) : null), [slug, pack, urls]);
    const isUnreadable = saved !== null && design === null;
    // What waits for its curtain (useCurtainInFront) goes on without it.
    const giveUp = useCallback(() => {
        if (eventId) giveUpCurtain(eventId);
    }, [eventId]);
    useEffect(() => {
        if (!isUnreadable) return;
        Sentry.captureException(new Error(`This app can't read the design "${slug}"`));
        giveUp();
    }, [giveUp, isUnreadable, slug]);

    const plain = fallback ?? <FeedLookTop {...props} />;
    if (!saved || !design) return plain;
    // Another design starts afresh, also after one that broke. A new version of the same one doesn't: the page is open.
    return (
        <Sentry.ErrorBoundary key={design.slug} fallback={plain} onError={giveUp}>
            <DesignedTop {...props} saved={saved} design={design} />
        </Sentry.ErrorBoundary>
    );
}

type DesignedTopProps = Omit<FeedDesignTopProps, 'fallback'> & { saved: FeedTopDesign; design: FeedDesign };

// The same frame as every other invitation's (FeedTopFrame), which can't stand here: a design's sections follow one another
// with nothing around them.
function DesignedTop({
    view,
    saved,
    design,
    edit,
    cover,
    coverRow,
    coverTools,
    graduatesRow,
    rsvp,
    moduleBlock,
    endLine,
    locked,
    arrival,
}: DesignedTopProps) {
    const app = useDesignWords();
    // The editor's typing is around its preview too, where nothing is typed.
    const typed = useEditableRenderContext(edit?.ctx ?? view.ctx);
    const ctx = edit ? typed : view.ctx;
    const { pack, urls } = useDrawnVersion(design.pack, design.urls);
    // Followed while the page is open. framer-motion's own hook reads it once.
    const still = useMediaQuery('(prefers-reduced-motion: reduce)');
    const { event } = saved;
    const { frame } = view;
    const lang = view.lang === 'en' ? 'en' : 'el';
    const { title: titleFont, body: bodyFont } = view.ctx.theme.fonts;
    const { page, isWaiting, isOver, open, end } = useDesignCurtain({ design: saved, hasCurtain: pack.opening !== undefined, still, ...arrival });

    const parts = edit?.parts ?? feedLookParts(view);
    const hasReply = frame.rsvp !== null || frame.middle.some(({ type }) => type === 'feedRsvp');
    const reply = hasReply ? rsvp : null;
    // As the app draws it on any other theme. Null: there is nothing to draw.
    const plainOf = (section: InvitationSection) => {
        if (section.type === 'feedCover') {
            const content = typeof cover === 'function' ? cover(feedTopArt(view.ctx), section, { ...coverTools, ctx: view.ctx }) : cover;
            return parts.block(section, parts.cover(section, content));
        }
        if (section.type === 'feedRsvp') {
            const answer = reply ?? edit?.noReply;
            return answer ? parts.block(section, answer) : null;
        }
        if (section.type !== 'feedModule') return parts.invitation(section);
        const block = moduleBlock?.(section);
        return block ? parts.block(section, block) : null;
    };
    const drawingOf = (section: InvitationSection) => {
        const own = plainOf(section);
        // A module the page draws nothing of, whatever the design has for it.
        if (section.type === 'feedModule' && !own) return null;
        const plain = own && (
            <AppSection view={view} design={{ pack, urls }}>
                {own}
            </AppSection>
        );
        return (
            <FeedDesignSection
                section={section}
                pack={pack}
                urls={urls}
                lang={lang}
                app={app}
                ctx={ctx}
                design={saved}
                still={still}
                reply={reply}
                plain={plain}
            />
        );
    };
    const draw = (section: InvitationSection) => (edit ? edit.wrap(section, drawingOf(section)) : drawingOf(section));
    // The app's own markup between two sections: a lock, or the graduates' date.
    const native = (content: ReactNode) =>
        content && (
            <AppSection view={view}>
                <FeedNative>{content}</FeedNative>
            </AppSection>
        );

    return (
        <div className={cn('dz_page', FEED_BANDS_CLASS, DESIGN_FONT_CLASSES)}>
            {/* Uploaded fonts: built only from validated names and urls, so safe to inline */}
            {view.fontFaces && <style>{view.fontFaces}</style>}
            <div ref={page} role="group" aria-label={event.title} className="outline-none">
                {/* Edit pencil and mode switch, in a row of their own that the cover's top flows into */}
                {coverRow && <div className="dz_row">{coverRow}</div>}

                <DesignRoot
                    pack={pack}
                    urls={urls}
                    lang={lang}
                    titleFont={titleFont}
                    bodyFont={bodyFont}
                    still={still}
                    editing={edit !== undefined}
                    waiting={isWaiting}
                >
                    {/* Cover */}
                    {draw(frame.cover)}
                    {native(graduatesRow?.(frame.cover, view.ctx))}

                    {/* The host's sections, and the locks of members-only ones */}
                    {native(locked?.(null))}
                    {frame.middle.map((section) => (
                        <Fragment key={section.id}>
                            {draw(section)}
                            {native(locked?.(section.id))}
                        </Fragment>
                    ))}

                    {/* RSVP */}
                    {frame.rsvp && draw(frame.rsvp)}
                </DesignRoot>

                {/* Closing line, over the empty end of the last section */}
                {endLine && (
                    <div className="dz_end section-end-line" style={{ ...lookVars(pack, titleFont, bodyFont), color: pack.colors.text }}>
                        <div>{endLine}</div>
                    </div>
                )}
            </div>

            {/* The curtain, until the guest opens it */}
            {!isOver && (
                <DesignCurtain
                    pack={pack}
                    urls={urls}
                    lang={lang}
                    title={event.title}
                    titleFont={titleFont}
                    bodyFont={bodyFont}
                    still={still}
                    onOpen={open}
                    onEnd={end}
                />
            )}
        </div>
    );
}
