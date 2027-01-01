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
import { DefaultLookCover } from '@/components/feed/layout/DefaultLookCover';
import { useDefaultLookContext } from '@/hooks/useDefaultLookContext';
import { useFeedCoverBlock } from '@/hooks/useFeedCoverBlock';
import { useFeedCoverFrameContext } from '@/hooks/useFeedCoverFrameContext';
import { useFeedCoverLookContext } from '@/hooks/useFeedCoverLookContext';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { coverTopKind, type GraduatePhotoContext, type GraduatePhotoTool } from '@/lib/feedGraduates';
import type { FeedTopArt } from '@/lib/feedTopArt';
import type { Graduate } from '@/lib/invitation/sections';
import { coverPhotoSettingsHref } from '@/lib/manageSectionTargets';

type FeedCoverBlockProps = {
    event: EventDetailResponseDto;
    isHost: boolean;
    wishlist: boolean;
    // In edit mode the cover takes no taps and draws no buttons of its own.
    editing?: boolean;
    // A Save my date theme's top illustration: what an event without a cover photo shows in the invitation.
    topArt?: FeedTopArt | null;
    // The round place and gift buttons: Social Feed's and the plain feed's. The invitation has none (owner, 2026-12-27).
    buttons?: boolean;
    // A Graduation event's graduates, from the layout's cover block: they take the banner's place (KAN-306).
    graduates?: readonly Graduate[];
    // The top's media and theme, to turn the graduates' photos into URLs.
    graduatesCtx?: GraduatePhotoContext;
    // The host's add of the first graduate, in the banner's place until there is one. Guests get none.
    onAddGraduate?: () => void;
    // Edit mode's photo tools on each graduate.
    graduatePhotoTool?: GraduatePhotoTool;
    // Those tools add a photo too; the setup guide's only move one.
    graduateCamera?: boolean;
};

const NO_GRADUATES: readonly Graduate[] = [];

// The feed's cover + title block (feedCover): the banner with the session and gift buttons. In its place: a Graduation
// event's graduates, then the default look's arch (KAN-346), the theme's frame with the cover photo (KAN-329) or the
// theme's top illustration.
export function FeedCoverBlock({
    event,
    isHost,
    wishlist,
    editing = false,
    topArt = null,
    buttons = true,
    graduates = NO_GRADUATES,
    graduatesCtx,
    onAddGraduate,
    graduatePhotoTool,
    graduateCamera,
}: FeedCoverBlockProps) {
    const t = useTranslations('FeedPage');
    const cover = useFeedCoverBlock(event, wishlist);
    const addPhotoHref = isHost && !editing ? coverPhotoSettingsHref(event.id) : undefined;
    const kind = coverTopKind(event.eventType, graduates, Boolean(onAddGraduate));
    // The theme's frame, empty until the event has a cover photo, in the plain banner's place: the host's camera in it
    // adds one. A theme's top illustration still shows before there is a photo (owner, 2026-12-18).
    const frame = useFeedCoverFrameContext();
    const look = useFeedCoverLookContext();
    const defaultLook = useDefaultLookContext();
    const coverMedia = event.coverMedia?.mediaUrl ? event.coverMedia : null;

    const actions = buttons && !editing && (
        <>
            {/* Ceremony and reception */}
            <EventSessionActionButtons event={event} />
            {/* Gift account */}
            {cover.giftHref && <FeedGiftButton href={cover.giftHref} name={cover.giftName} />}
        </>
    );

    if (kind === 'graduates' && graduatesCtx) {
        return (
            <section className="relative isolate mt-3">
                <GraduatesTop
                    graduates={graduates}
                    title={event.title}
                    media={graduatesCtx}
                    photoTool={graduatePhotoTool}
                    hasCamera={graduateCamera}
                />
            </section>
        );
    }

    if (defaultLook) {
        return (
            <section className="relative isolate">
                <DefaultLookCover
                    look={defaultLook}
                    coverMedia={coverMedia}
                    title={event.title}
                    actions={actions}
                    addPhotoHref={addPhotoHref}
                    onAddGraduate={kind === 'addGraduate' ? onAddGraduate : undefined}
                />
            </section>
        );
    }

    if (kind === 'addGraduate' && onAddGraduate) {
        return (
            <section className="relative isolate mt-3">
                {/* Add graduate */}
                <GraduatesEmptyTop onAdd={onAddGraduate} />

                {/* Title */}
                <BannerTitle title={event.title} />
            </section>
        );
    }

    if (frame && (coverMedia || frame.tools || !topArt)) {
        return (
            <section className="relative isolate mt-3">
                <FeedCoverFrame frame={frame} coverMedia={coverMedia} title={event.title} actions={actions} addPhotoHref={addPhotoHref} />
            </section>
        );
    }

    if (topArt && !event.coverMedia) {
        return (
            <section className="relative isolate mt-3">
                <FeedCoverArt art={topArt} title={event.title} actions={actions} />
            </section>
        );
    }

    return (
        <section data-feed-banner="" className="relative isolate mt-3">
            <Banner
                image={event.coverMedia?.mediaUrl ?? null}
                illustrationUrl={event.theme?.illustrationUrl ?? null}
                onIllustrationError={cover.onIllustrationError}
                title={event.title}
                glowVisible={cover.pageLoaded}
                fallbackActionHref={addPhotoHref}
                fallbackActionLabel={t('addCoverPhoto')}
                actions={actions}
                titleBelow={look !== null}
            />
        </section>
    );
}
