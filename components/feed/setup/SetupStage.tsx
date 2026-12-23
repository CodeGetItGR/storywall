'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useCallback } from 'react';

import { ThemeFeedSurface } from '@/components/admin/saveMyDate/themes/ThemeFeedSurface';
import { FeedGalleryPlaceholder } from '@/components/feed/edit/FeedGalleryPlaceholder';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import { FeedLook } from '@/components/feed/layout/FeedLook';
import { feedLookParts, FeedLookTop } from '@/components/feed/layout/FeedLookTop';
import { FeedRsvpBlock } from '@/components/feed/layout/FeedRsvpBlock';
import type { FeedCoverTop } from '@/components/feed/layout/FeedTopFrame';
import { useFeedModuleBlockPart } from '@/hooks/useFeedModuleBlockPart';
import { useInvitationSetupFit } from '@/hooks/useInvitationSetupFit';
import type { InvitationSetupPicture } from '@/hooks/useInvitationSetupPicture';
import type { SetupPlacePart } from '@/hooks/useInvitationSetupWizard';
import { coverGraduates } from '@/lib/feedGraduates';
import type { FeedTopArt } from '@/lib/feedTopArt';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { StageFocus } from '@/lib/invitationSetup/stage';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';
import { SignedOutEventProvider } from '@/providers/SignedOutEventProvider';

const RISE = 'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3.5 motion-safe:duration-700';

// Where each part of the place step is in its picture: the date, then the places, the reception last.
const PART_FOCUS: Record<SetupPlacePart, StageFocus> = { date: 'start', ceremony: 1, reception: 'end' };

// The setup wizard's live picture: the invitation as the feed draws it for a guest, with nothing in it to press. The
// signed-out event context keeps every host piece away; the flag draws the feed's invitation look.
export function SetupStage({ picture }: { picture: InvitationSetupPicture }) {
    return (
        <SignedOutEventProvider>
            <FeedEditorFlagProvider enabled>
                {/* The page surface and its content box fill the picture: the pieces are placed against them. The examples are
                    darker than in the editor (45%), to be read on a painted page. */}
                <div className="absolute inset-0 overflow-hidden [&_.feed-backdrop-content]:h-full [&_.smd-text-hint]:opacity-70! [&>[data-event-scope]]:h-full">
                    <ThemeFeedSurface page={picture.page}>
                        <StageContent picture={picture} />
                    </ThemeFeedSurface>
                </div>
            </FeedEditorFlagProvider>
        </SignedOutEventProvider>
    );
}

function StageContent({ picture }: { picture: InvitationSetupPicture }) {
    const t = useTranslations('InvitationEditor');
    const { coverEvent, event, view, content, part, deadline } = picture;
    const moduleBlock = useFeedModuleBlockPart(event);
    const cover = useCallback(
        (topArt: FeedTopArt | null, coverSection: InvitationSection, coverTop: FeedCoverTop) => (
            <FeedCoverBlock
                event={coverEvent}
                topArt={topArt}
                isHost={false}
                wishlist={false}
                places={false}
                graduates={coverGraduates(coverSection)}
                graduatesCtx={coverTop.ctx}
            />
        ),
        [coverEvent],
    );
    const rsvp = <FeedRsvpBlock eventId={event.id} deadline={deadline} />;

    if (content.kind === 'whole') {
        return (
            // The whole invitation, scrolling
            <div tabIndex={0} role="region" aria-label={t('preview')} className="h-full overflow-y-auto overscroll-contain focus-ring">
                <div inert className={`mx-auto w-full max-w-lg pb-28 ${RISE}`}>
                    <FeedLookTop view={view} mode="invitation" cover={cover} stories={null} rsvp={rsvp} moduleBlock={moduleBlock} />
                </div>
            </div>
        );
    }

    if (content.kind === 'cover') {
        return (
            <FittedPiece key="cover" smallest={0.5}>
                <FeedLookTop view={view} mode="invitation" cover={cover} stories={null} rsvp={null} />
            </FittedPiece>
        );
    }

    const parts = feedLookParts(view);
    const draw = (section: InvitationSection) => {
        if (section.type === 'feedRsvp') return parts.block(section, rsvp);
        if (section.type === 'gallery' && section.data.images.length === 0)
            return parts.block(
                section,
                <div className="h-32">
                    <FeedGalleryPlaceholder />
                </div>,
            );
        if (section.type === 'feedModule') return parts.block(section, moduleBlock(section));
        return parts.invitation(section);
    };
    return (
        <FittedPiece key={content.key} focus={content.key === 'place' ? PART_FOCUS[part] : 'start'}>
            <FeedLook ctx={view.ctx} lang={view.lang} fontFaces={view.fontFaces}>
                {content.sections.map((section) => (
                    <div key={drawKey(section)} data-setup-section="">
                        {draw(section)}
                    </div>
                ))}
            </FeedLook>
        </FittedPiece>
    );
}

// The gift section fits its IBAN to one line only when it is first drawn, so each new IBAN draws it again.
const drawKey = (section: InvitationSection) => (section.type === 'gift' ? `${section.id} ${section.data.iban}` : section.id);

// A piece of the invitation in the middle of the picture, clear of the progress above and the sheet's edge below. A
// taller one scrolls by itself, fading out at the edges; nothing in it can be pressed.
function FittedPiece({ children, focus = 'start', smallest }: { children: ReactNode; focus?: StageFocus; smallest?: number }) {
    const t = useTranslations('InvitationEditor');
    const { roomRef, pieceRef, style, box, scrolls } = useInvitationSetupFit(focus, smallest);

    return (
        <div
            ref={roomRef}
            role="region"
            aria-label={t('preview')}
            tabIndex={scrolls ? 0 : undefined}
            className="absolute inset-x-0 top-8 bottom-8 no-scrollbar scroll-fade overflow-x-hidden overflow-y-auto overscroll-contain focus-ring motion-safe:scroll-smooth lg:bottom-10"
        >
            <div inert style={box} className={`overflow-hidden ${RISE}`}>
                <div
                    ref={pieceRef}
                    style={style}
                    className="relative mx-auto w-full max-w-md motion-safe:transition-transform motion-safe:duration-300"
                >
                    {children}
                </div>
            </div>
        </div>
    );
}
