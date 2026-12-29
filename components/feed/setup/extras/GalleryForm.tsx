'use client';

import { useTranslations } from 'next-intl';

import { SetupIcon } from '@/components/feed/setup/SetupIcon';
import { ERROR_TEXT, PHOTO_BUTTON } from '@/components/feed/setup/setupStyles';
import { MediaFileInput } from '@/components/ui/MediaFileInput';
import { useGalleryEditor } from '@/hooks/useGalleryEditor';
import { PhotoUploadsContext } from '@/hooks/usePhotoUploadsContext';
import { PHOTO_ACCEPT } from '@/lib/invitation/photoUpload';
import { extraFormSection } from '@/lib/invitationSetup/extras';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import type { SectionOf } from '@/lib/invitationSetup/sectionEdits';

// The gallery's photos, several at a time.
export function GalleryForm({ wizard }: SetupFormProps) {
    const section = extraFormSection(wizard.draft.document, 'gallery');
    if (!section) return null;

    return (
        <PhotoUploadsContext.Provider value={wizard.photos}>
            <GalleryPhotos wizard={wizard} section={section} />
        </PhotoUploadsContext.Provider>
    );
}

function GalleryPhotos({ wizard, section }: SetupFormProps & { section: SectionOf<'gallery'> }) {
    const t = useTranslations('InvitationEditor.photos');
    const tChoose = useTranslations('Vendors.sneakPeek');
    const gallery = useGalleryEditor({ sectionId: section.id, images: section.data.images, edit: wizard.draft.store.getState().edit });
    const uploading = gallery.adding.length > 0;

    return (
        <div>
            {/* Choose photos */}
            <label className={PHOTO_BUTTON}>
                <MediaFileInput
                    multiple
                    accept={PHOTO_ACCEPT}
                    onChange={gallery.onFiles}
                    disabled={uploading || !gallery.canAdd}
                    aria-label={tChoose('choose')}
                    className="sr-only"
                />
                <SetupIcon src="/icons/sections/gallery.svg" alt={tChoose('choose')} className="size-7.5" />
                {uploading ? t('uploading') : tChoose('choose')}
            </label>

            {/* How many there are */}
            {gallery.count > 0 && <p className="mt-2 text-sm text-ink-muted">{t('gallery.count', { count: gallery.count })}</p>}
            {gallery.problem && (
                <p role="alert" className={ERROR_TEXT}>
                    {t(`errors.${gallery.problem}`)}
                </p>
            )}
        </div>
    );
}
