'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { Banner } from '@/components/feed/Banner';
import { BannerTitle } from '@/components/feed/BannerTitle';
import { EventSessionActionButtons } from '@/components/feed/EventSessionActionButtons';
import { FeedCoverArt } from '@/components/feed/FeedCoverArt';
import { GraduatesEmptyTop } from '@/components/feed/graduates/GraduatesEmptyTop';
import { GraduatesTop } from '@/components/feed/graduates/GraduatesTop';
import { AppLink } from '@/components/ui/AppLink';
import { useFeedCoverBlock } from '@/hooks/useFeedCoverBlock';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { coverTopKind, type GraduatePhotoContext, type GraduatePhotoTool } from '@/lib/feedGraduates';
import type { FeedTopArt } from '@/lib/feedTopArt';
import type { Graduate } from '@/lib/invitation/sections';
import { coverPhotoSettingsHref } from '@/lib/manageSectionTargets';

type FeedCoverBlockProps = {
    event: EventDetailResponseDto;
    isHost: boolean;
    wishlist: boolean;
    // Drawn as a small picture (the Overview's feed banner): the banner image isn't preloaded.
    thumbnail?: boolean;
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

// The feed's cover + title block (feedCover): the banner with the session and gift buttons.
export function FeedCoverBlock({
    event,
    isHost,
    wishlist,
    thumbnail,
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

    const actions = !editing && (
        <>
            {places && <EventSessionActionButtons event={event} />}
            {/* Gift account */}
            {cover.giftHref && (
                <AppLink
                    href={cover.giftHref}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-background/92 text-ink shadow-[0_8px_22px_rgba(36,31,26,0.18)] transition-transform hover:-translate-y-0.5"
                >
                    <Image src="/icons/present.svg" alt={cover.giftName} width={22} height={22} className="h-5 w-5" unoptimized />
                </AppLink>
            )}
        </>
    );

    if (kind === 'graduates' && graduatesCtx) {
        return (
            <section className="relative isolate mt-3">
                <GraduatesTop
                    graduates={graduates}
                    title={event.title}
                    media={graduatesCtx}
                    actions={actions}
                    clearPill={clearPill}
                    photoTool={graduatePhotoTool}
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
                <BannerTitle title={event.title} clearPill={Boolean(clearPill)} />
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
                thumbnail={thumbnail}
                clearPill={clearPill}
                actions={actions}
            />
        </section>
    );
}
