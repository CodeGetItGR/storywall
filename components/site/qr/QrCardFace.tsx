import { ProtectedImage } from '@/components/common/ProtectedImage';
import type { Locale } from '@/i18n/config';
import { QR_CARD_DESIGNS, qrCardPicture, qrPicture } from '@/lib/site/qr';

type QrCardFaceProps = { alt: string; design: (typeof QR_CARD_DESIGNS)[number]; locale: Locale; sizes: string };

// A table card's design with StoryWall's own code where the code goes.
export function QrCardFace({ alt, design, locale, sizes }: QrCardFaceProps) {
    return (
        <>
            <ProtectedImage
                alt={alt}
                className="block size-full"
                height={852}
                loading="lazy"
                sizes={sizes}
                src={qrCardPicture(design.key, locale)}
                width={600}
            />
            <span
                aria-hidden="true"
                className="absolute aspect-square bg-cover"
                style={{ ...design.code, backgroundImage: `url(${qrPicture('qr-code')})` }}
            />
        </>
    );
}
