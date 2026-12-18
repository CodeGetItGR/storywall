import type { VendorArt } from '@/components/vendorPages/art/VendorPageArt';
import { ArtTile } from '@/components/vendors/me/VendorToolArt';
import { cn } from '@/lib/utils';

// A service or tool drawing at row size: the 72px tile from the vendor pages, scaled down. Decoration only: the title
// next to it names it. Muted for what isn't out yet.
export function BusinessArt({ art: { Art, wash }, size, muted = false }: { art: VendorArt; size: 'row' | 'tool'; muted?: boolean }) {
    return (
        <div aria-hidden="true" className={cn('shrink-0', size === 'row' ? 'size-15' : 'size-14', muted && 'opacity-75 grayscale-[.7]')}>
            <div className={cn('origin-top-left', size === 'row' ? 'scale-[0.8333]' : 'scale-[0.7778]')}>
                <ArtTile wash={wash}>
                    <Art />
                </ArtTile>
            </div>
        </div>
    );
}
