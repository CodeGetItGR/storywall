import { ProtectedImage } from '@/components/common/ProtectedImage';
import { qrPicture } from '@/lib/site/qr';
import { cn } from '@/lib/utils';

type QrGuestPhotoProps = { alt: string; className?: string; picture: string };

// A guest's photo at the size the album shows it. The copies that fly through a scene ask for the same file, so they
// cost nothing extra and wait until the visitor is near.
export function QrGuestPhoto({ alt, className, picture }: QrGuestPhotoProps) {
    return (
        <ProtectedImage
            alt={alt}
            className={cn('size-full object-cover', className)}
            height={664}
            loading="lazy"
            sizes="(max-width: 900px) 20vw, 100px"
            src={qrPicture(picture)}
            width={612}
        />
    );
}
