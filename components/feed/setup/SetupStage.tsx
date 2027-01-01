'use client';

import './setupStage.css';

import { useTranslations } from 'next-intl';
import { type ReactNode, useCallback, useRef } from 'react';

import { ThemeFeedSurface } from '@/components/admin/saveMyDate/themes/ThemeFeedSurface';
import { FeedGalleryPlaceholder } from '@/components/feed/edit/FeedGalleryPlaceholder';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import { FeedLook } from '@/components/feed/layout/FeedLook';
import { feedLookParts, FeedLookTop } from '@/components/feed/layout/FeedLookTop';
import type { FeedCoverTop } from '@/components/feed/layout/FeedTopFrame';
import { InvitationRsvpPicture } from '@/components/feed/rsvp/InvitationRsvpPicture';
import { useFeedModuleBlockPart } from '@/hooks/useFeedModuleBlockPart';
import { useInvitationSetupFit } from '@/hooks/useInvitationSetupFit';
import type { InvitationSetupPicture } from '@/hooks/useInvitationSetupPicture';
import type { SetupPlacePart } from '@/hooks/useInvitationSetupWizard';
import { useOnlyPressable } from '@/hooks/useOnlyPressable';
import { coverGraduates } from '@/lib/feedGraduates';
import type { FeedTopArt } from '@/lib/feedTopArt';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { SetupTyping, StageFocus } from '@/lib/invitationSetup/stage';
import { cn } from '@/lib/utils';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';
import { SignedOutEventProvider } from '@/providers/SignedOutEventProvider';

const RISE = 'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3.5 motion-safe:duration-700';

// Where each part of the place step is in its picture: the date, then the places, the reception last.
const PART_FOCUS: Record<SetupPlacePart, StageFocus> = { date: 'start', ceremony: 1, reception: 'end' };

// The setup wizard's live picture: the invitation as the feed draws it for a guest, with nothing in it to press but
// its photos' move and zoom. The signed-out event context keeps every host piece away; the flag
// draws the feed's invitation look. typing: the field being typed in while the phone keyboard is open.
export function SetupStage({ picture, typing = null }: SetupStageProps) {
    return (
        <SignedOutEventProvider>
            <FeedEditorFlagProvider enabled>
                {/* The page surface and its content box fill the picture: the pieces are placed against them. Without a
                    theme's own bands (an older event), the examples are as dark as on them (feedLayout.css), to be read. */}
                <div className="absolute inset-0 overflow-hidden [&_.feed-backdrop-content]:h-full [&_.smd-invitation:not(.feed-themed)_.smd-text-hint]:opacity-80! [&>[data-event-scope]]:h-full">
                    <ThemeFeedSurface page={picture.page}>
                        <StageContent picture={picture} typing={typing} />
                    </ThemeFeedSurface>
                </div>
            </FeedEditorFlagProvider>
        </SignedOutEventProvider>
    );
}

type SetupStageProps = { picture: InvitationSetupPicture; typing?: SetupTyping | null };

function StageContent({ picture, typing = null }: SetupStageProps) {
    const t = useTranslations('InvitationEditor');
    const { coverEvent, event, view, content, coverTools, part, giftAccount, rsvpClosed } = picture;
    const moduleBlock = useFeedModuleBlockPart(event, { asGuest: true, typedGift: giftAccount });
    const cover = useCallback(
        (topArt: FeedTopArt | null, coverSection: InvitationSection, coverTop: FeedCoverTop) => (
            <FeedCoverBlock
                event={coverEvent}
                topArt={topArt}
                isHost={false}
                wishlist={false}
                buttons={false}
                graduates={coverGraduates(coverSection)}
                graduatesCtx={coverTop.ctx}
                graduatePhotoTool={coverTop.graduatePhotoTool}
                graduateCamera={false}
            />
        ),
        [coverEvent],
    );
    // What a guest who hasn't replied sees, as in edit mode's preview (hooks/useFeedRsvpPart).
    const rsvp = <InvitationRsvpPicture event={event} closed={rsvpClosed} />;

    if (content.kind === 'whole') {
        return (
            // The whole invitation, scrolling: on a theme's own bands it is as wide as the page, as on the feed
            <div tabIndex={0} role="region" aria-label={t('preview')} className="h-full overflow-y-auto overscroll-contain focus-ring">
                <div inert className={cn('mx-auto w-full pb-28', !view.ctx.themeLook && 'max-w-lg', RISE)}>
                    <FeedLookTop view={view} mode="invitation" cover={cover} stories={null} rsvp={rsvp} moduleBlock={moduleBlock} />
                </div>
            </div>
        );
    }

    if (content.kind === 'cover') {
        return (
            // The cover shows whole, however small; the graduates stay large enough to read
            <FittedPiece
                key="cover"
                smallest={coverTools?.graduatePhotoTool ? 1 : 0.5}
                typing={typing}
                fades={!view.ctx.themeLook}
                pressable={Boolean(coverTools)}
            >
                <FeedLookTop view={view} mode="invitation" cover={cover} coverTools={coverTools} stories={null} rsvp={null} />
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
        <FittedPiece
            key={content.key}
            typing={typing}
            fades={!view.ctx.themeLook}
            focus={content.key === 'place' ? PART_FOCUS[part] : 'start'}
            pressable
        >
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
// taller one scrolls by itself. fades: it fades out into the page at the edges, which a theme's own bands reach. pressable:
// it may have photo tools, and only those can be pressed.
type FittedPieceProps = {
    children: ReactNode;
    focus?: StageFocus;
    smallest?: number;
    typing: SetupTyping | null;
    fades: boolean;
    pressable?: boolean;
};

function FittedPiece({ children, focus = 'start', smallest, typing, fades, pressable = false }: FittedPieceProps) {
    const t = useTranslations('InvitationEditor');
    const { roomRef, pieceRef, style, box, scrolls } = useInvitationSetupFit(focus, smallest, typing);
    const boxRef = useRef<HTMLDivElement>(null);
    useOnlyPressable(boxRef, '[data-photo-move]', pressable);

    return (
        <div
            ref={roomRef}
            role="region"
            aria-label={t('preview')}
            tabIndex={scrolls ? 0 : undefined}
            className={cn(
                'absolute inset-0 no-scrollbar overflow-x-hidden overflow-y-auto overscroll-contain focus-ring motion-safe:scroll-smooth',
                fades && 'scroll-fade',
            )}
        >
            {/* Clipped, not hidden: the photo tools stick to the room's edge, not this box's. */}
            {/* No transition: the rise's duration would also slow the box's height, and the scroll set as it grows is lost. */}
            <div ref={boxRef} inert={!pressable} style={box} className={cn('overflow-clip transition-none', RISE)}>
                <div
                    ref={pieceRef}
                    style={style}
                    className="setup-piece relative mx-auto w-full max-w-md motion-safe:transition-transform motion-safe:duration-300"
                >
                    {children}
                </div>
            </div>
        </div>
    );
}
