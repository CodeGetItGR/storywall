'use client';

import { useTranslations } from 'next-intl';

import { Banner } from '@/components/feed/Banner';
import { BannerTitle } from '@/components/feed/BannerTitle';
import { EventSessionActionButtons } from '@/components/feed/EventSessionActionButtons';
import { FeedCoverArt } from '@/components/feed/FeedCoverArt';
import { FeedCoverFrame } from '@/components/feed/FeedCoverFrame';
import { FeedGiftButton } from '@/components/feed/FeedGiftButton';
import { GraduatesEmptyTop } from '@/components/feed/graduates/GraduatesEmptyTop';
import { GraduatesTop } from '@/components/feed/graduates/GraduatesTop';
import { useFeedCoverBlock } from '@/hooks/useFeedCoverBlock';
import { useFeedCoverFrameContext } from '@/hooks/useFeedCoverFrameContext';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { coverTopKind, type GraduatePhotoContext, type GraduatePhotoTool } from '@/lib/feedGraduates';
import type { FeedTopArt } from '@/lib/feedTopArt';
import type { Graduate } from '@/lib/invitation/sections';
import { coverPhotoSettingsHref } from '@/lib/manageSectionTargets';

type FeedCoverBlockProps = {
    event: EventDetailResponseDto;
    isHost: boolean;
    wishlist: boolean;
    // The Invitation | Social Feed pill sits on the cover's bottom edge: the title keeps clear of it.
    clearPill?: boolean;
    // In edit mode the cover takes no taps and draws no buttons of its own.
    editing?: boolean;
    // A Save my date theme's top illustration: what an event without a cover photo shows in the invitation.
    topArt?: FeedTopArt | null;
    // The round place buttons; left out while the invitation shows its own Places section (KAN-293).
    places?: boolean;
    // A Graduation event's graduates, from the layout's cover block: they take the banner's place (KAN-306).
    graduates?: readonly Graduate[];
    // The top's media and theme, to turn the graduates' photos into URLs.
    graduatesCtx?: GraduatePhotoContext;
    // The host's add of the first graduate, in the banner's place until there is one. Guests get none.
    onAddGraduate?: () => void;
    // Edit mode's photo tools on each graduate.
    graduatePhotoTool?: GraduatePhotoTool;
};

const NO_GRADUATES: readonly Graduate[] = [];

// The feed's cover + title block (feedCover): the banner with the session and gift buttons. In its place: a Graduation
// event's graduates, then the theme's frame with the cover photo (KAN-329), then the theme's top illustration.
export function FeedCoverBlock({
    event,
    isHost,
    wishlist,
    clearPill,
    editing = false,
    topArt = null,
    places = true,
    graduates = NO_GRADUATES,
    graduatesCtx,
    onAddGraduate,
    graduatePhotoTool,
}: FeedCoverBlockProps) {
    const t = useTranslations('FeedPage');
    const cover = useFeedCoverBlock(event, wishlist);
    const addPhotoHref = isHost && !editing ? coverPhotoSettingsHref(event.id) : undefined;
    const kind = coverTopKind(event.eventType, graduates, Boolean(onAddGraduate));
    // Guests see the frame once the event has a cover photo; the host editing, the empty frame with its camera.
    const frame = useFeedCoverFrameContext();
    const coverMedia = event.coverMedia?.mediaUrl ? event.coverMedia : null;

    const actions = !editing && (
        <>
            {places && <EventSessionActionButtons event={event} />}
            {/* Gift account */}
            {cover.giftHref && <FeedGiftButton href={cover.giftHref} name={cover.giftName} />}
        </>
    );

    if (kind === 'graduates' && graduatesCtx) {
        return (
            <section className="relative isolate mt-3">
                <GraduatesTop graduates={graduates} title={event.title} media={graduatesCtx} clearPill={clearPill} photoTool={graduatePhotoTool} />
            </section>
        );
    }

    if (kind === 'addGraduate' && onAddGraduate) {
        return (
            <section className="relative isolate mt-3">
                {/* Add graduate */}
                <GraduatesEmptyTop onAdd={onAddGraduate} />

                {/* Title */}
                <BannerTitle title={event.title} clearPill={Boolean(clearPill)} />
            </section>
        );
    }

    if (frame && (coverMedia || frame.tools?.onAddPhoto)) {
        return (
            <section className="relative isolate mt-3">
                <FeedCoverFrame frame={frame} coverMedia={coverMedia} title={event.title} actions={actions} clearPill={clearPill} />
            </section>
        );
    }

    if (topArt && !event.coverMedia) {
        return (
            <section className="relative isolate mt-3">
                <FeedCoverArt art={topArt} title={event.title} actions={actions} clearPill={clearPill} />
            </section>
        );
    }

    return (
        <section className="relative isolate mt-3">
            <Banner
                image={event.coverMedia?.mediaUrl ?? null}
                illustrationUrl={event.theme?.illustrationUrl ?? null}
                onIllustrationError={cover.onIllustrationError}
                title={event.title}
                glowVisible={cover.pageLoaded}
                fallbackActionHref={addPhotoHref}
                fallbackActionLabel={t('addCoverPhoto')}
                clearPill={clearPill}
                actions={actions}
            />
        </section>
    );
}
