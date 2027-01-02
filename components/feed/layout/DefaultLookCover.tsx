import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { AddCoverPhotoLink } from '@/components/feed/AddCoverPhotoLink';
import { BannerTitle } from '@/components/feed/BannerTitle';
import type { MediaResponseDto } from '@/lib/api/types';
import type { DefaultLook } from '@/lib/defaultLook';

type DefaultLookCoverProps = {
    look: DefaultLook;
    // The event's cover photo; null: the look's painted view.
    coverMedia: Pick<MediaResponseDto, 'mediaUrl'> | null;
    title: string;
    actions: ReactNode;
    // The host's add of a cover photo, until there is one.
    addPhotoHref?: string;
    // On a Graduation event, the host's add of the first graduate instead.
    onAddGraduate?: () => void;
};

const SIZES = '(max-width: 500px) 80vw, 400px';
const ON_ARCH = 'absolute bottom-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap';

// The top of a new event's invitation without a theme (KAN-346): the cover photo or the painted view in an arch, with
// the event's title under it.
export function DefaultLookCover({ look, coverMedia, title, actions, addPhotoHref, onAddGraduate }: DefaultLookCoverProps) {
    const t = useTranslations();
    const photo = coverMedia?.mediaUrl;

    return (
        <div className="relative w-full pt-2">
            {/* Arch */}
            <div className="relative mx-auto aspect-[1/1.06] w-[min(80%,400px)]">
                {/* Line */}
                <span
                    aria-hidden="true"
                    className="absolute -inset-2 rounded-[50%_50%_18px_18px/47%_47%_18px_18px] border-[1.5px] opacity-65"
                    style={{ borderColor: look.theme.colors.primary }}
                />

                {/* Cover photo, or the painted view */}
                <div className="relative isolate h-full overflow-hidden rounded-[50%_50%_12px_12px/47%_47%_12px_12px]">
                    <ProtectedImage
                        src={photo ?? look.view}
                        alt={photo ? title : t(`InvitationRenderer.defaultLookAlt.${look.id}`)}
                        fill
                        className="object-cover"
                        preload
                        sizes={SIZES}
                    />
                </div>

                {/* Add graduate, or add cover photo */}
                {onAddGraduate ? (
                    <button
                        type="button"
                        onClick={onAddGraduate}
                        className={`${ON_ARCH} rounded-full bg-ink px-5 py-2.5 font-sans text-sm font-medium text-white shadow-[0_6px_18px_rgba(0,0,0,0.18)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary`}
                    >
                        {t('InvitationEditor.sectionSettings.addGraduate')}
                    </button>
                ) : (
                    addPhotoHref && !photo && <AddCoverPhotoLink href={addPhotoHref} label={t('FeedPage.addCoverPhoto')} className={ON_ARCH} />
                )}
            </div>

            {/* Buttons */}
            <div className="absolute top-0 right-2 z-20 flex flex-col items-end gap-2 p-3">{actions}</div>

            {/* Title */}
            <BannerTitle title={title} />
        </div>
    );
}
