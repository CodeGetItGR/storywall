import { getImageProps } from 'next/image';

import type { SiteScreen } from '@/components/site/shared/SitePhone';
import { SCENE_PHONE_SIZES } from '@/lib/site/home/scene';
import { cn } from '@/lib/utils';

type SceneScreenProps = { className?: string; eager?: boolean; screen: SiteScreen };

// An app screen drawn a second time, over a phone that already shows and names it: decoration, without an alt text.
export function SceneScreen({ className, eager = false, screen: { src, width, height } }: SceneScreenProps) {
    const { alt: _alt, ...image } = getImageProps({
        alt: src,
        src,
        width,
        height,
        sizes: SCENE_PHONE_SIZES,
        loading: eager ? 'eager' : 'lazy',
    }).props;
    // eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element
    return <img {...image} aria-hidden="true" className={cn('block h-auto w-full max-w-none select-none', className)} draggable={false} />;
}
