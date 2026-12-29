import { ProtectedImage } from '@/components/common/ProtectedImage';
import { type InvitationThemeCardDto, themeCardBackground } from '@/lib/invitation/themeCatalogue';

type ShowcasePictureProps = { alt: string; className: string; sizes: string; theme: InvitationThemeCardDto };

// A design's picture, filling the box around it. A design without one shows its colour, as in the catalogue.
export function ShowcasePicture({ alt, className, sizes, theme }: ShowcasePictureProps) {
    if (theme.cardThumbUrl) return <ProtectedImage fill alt={alt} className={className} sizes={sizes} src={theme.cardThumbUrl} />;
    return <div aria-label={alt} className="absolute inset-0" role="img" style={{ background: themeCardBackground(theme.cardColor) }} />;
}
