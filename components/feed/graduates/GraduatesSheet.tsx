'use client';

import { useTranslations } from 'next-intl';

import { Modal } from '@/components/ui/modal';
import { graduateInitials, type GraduatePhotoContext, graduateTilePhoto } from '@/lib/feedGraduates';
import type { Graduate } from '@/lib/invitation/sections';

type GraduatesSheetProps = {
    open: boolean;
    onClose: () => void;
    graduates: readonly Graduate[];
    media: GraduatePhotoContext;
};

// The Graduates sheet (KAN-306), from the cap button under a Graduation event's top: each graduate with their photo,
// name, and degree and university, which the tiles leave out.
export function GraduatesSheet({ open, onClose, graduates, media }: GraduatesSheetProps) {
    const t = useTranslations('FeedPage');

    return (
        <Modal ariaLabel={t('graduates')} closeLabel={t('close')} onClose={onClose} open={open} size="sm" variant="sheet">
            <Modal.Body className="p-5 sm:p-6">
                {/* Header */}
                <h2 className="pr-10 text-lg font-bold text-ink">{t('graduates')}</h2>

                {/* Graduates */}
                <ul className="mt-3 flex flex-col divide-y divide-ink/8">
                    {graduates.map((graduate) => (
                        <GraduateSheetRow key={graduate.id} graduate={graduate} media={media} />
                    ))}
                </ul>
            </Modal.Body>
        </Modal>
    );
}

// One graduate in the sheet: the photo (or the initials), the name, then the degree and university on one line.
function GraduateSheetRow({ graduate, media }: { graduate: Graduate; media: GraduatePhotoContext }) {
    const photo = graduateTilePhoto(graduate, media);
    const details = [graduate.degree, graduate.university].map((text) => text.trim()).filter(Boolean);

    return (
        <li className="flex items-center gap-3 py-3">
            {/* Photo */}
            {photo.src ? (
                <span className="block h-12 w-12 shrink-0 overflow-hidden rounded-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.src} alt={photo.alt} style={photo.style} className="h-full w-full object-cover object-[50%_20%]" />
                </span>
            ) : (
                <span
                    aria-hidden="true"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--color-primary)_62%,black)] text-sm font-semibold text-white"
                >
                    {graduateInitials(graduate.name)}
                </span>
            )}

            {/* Name, degree and university */}
            <div className="min-w-0">
                <p className="m-0 text-base leading-snug font-semibold break-words text-ink">{graduate.name}</p>
                {details.length > 0 && <p className="m-0 mt-0.5 text-sm leading-snug break-words text-ink-muted">{details.join(' · ')}</p>}
            </div>
        </li>
    );
}
