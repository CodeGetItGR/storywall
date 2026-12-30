import { HOME_ART, type HomeArtName } from '@/lib/site/home/art';
import { cn } from '@/lib/utils';

type SceneArtProps = {
    art: HomeArtName;
    className?: string;
    // On the first screen: loads with the page.
    eager?: boolean;
    // The biggest one there: loads before the others.
    priority?: boolean;
};

// One drawing or small photo around a phone. Decoration, so screen readers skip it and it has no alt text.
export function SceneArt({ art, className, eager = false, priority = false }: SceneArtProps) {
    const { width, height } = HOME_ART[art];
    return (
        // The files are already twice the size they are drawn at, so they skip next/image.
        // eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element
        <img
            aria-hidden="true"
            className={cn('pointer-events-none block h-auto w-full max-w-none select-none', className)}
            decoding="async"
            draggable={false}
            fetchPriority={priority ? 'high' : undefined}
            height={height}
            loading={eager ? 'eager' : 'lazy'}
            src={`/site/home/${art}.webp`}
            width={width}
        />
    );
}
