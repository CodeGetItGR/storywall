'use client';

import { Camera } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { MouseEventHandler } from 'react';

import { AppLink } from '@/components/ui/AppLink';

// onClick adds the photo here; href goes to where it is set (the feed's saved cover frame, for the host).
type PhotoCameraButtonProps = {
    // With a photo the camera is a small button at the bottom; without one it sits in the middle with a label.
    hasPhoto: boolean;
    isSmall?: boolean;
} & ({ onClick: MouseEventHandler<HTMLButtonElement>; href?: never } | { href: string; onClick?: never });

const SMALL =
    'smd-photo-camera absolute bottom-3 left-1/2 z-10 grid h-11 w-11 -translate-x-1/2 place-items-center rounded-full bg-black/55 text-white shadow-md transition-colors hover:bg-black/70 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none';
const EMPTY =
    'smd-photo-camera absolute top-1/2 left-1/2 z-10 flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-2 rounded-xl p-3 text-sm text-[#8a8a8a] transition-colors hover:text-[#5f5a56] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';

// The camera over a photo place on the canvas (old wedartCameraIcon): adds or replaces the photo.
export function PhotoCameraButton({ hasPhoto, isSmall = hasPhoto, onClick, href }: PhotoCameraButtonProps) {
    const t = useTranslations('InvitationEditor.photos');
    const label = hasPhoto ? t('change') : t('upload');
    const className = isSmall ? SMALL : EMPTY;
    const content = isSmall ? (
        <Camera className="h-5 w-5" aria-hidden="true" />
    ) : (
        <>
            <Camera className="h-8 w-8" aria-hidden="true" />
            <span>{t('empty')}</span>
        </>
    );

    return href ? (
        <AppLink href={href} aria-label={label} title={label} className={className}>
            {content}
        </AppLink>
    ) : (
        <button type="button" aria-label={label} title={label} onClick={onClick} className={className}>
            {content}
        </button>
    );
}
