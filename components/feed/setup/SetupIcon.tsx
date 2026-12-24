import { cn } from '@/lib/utils';

// One of the app's gradient icons. The words are always beside it, so screen readers skip it.
export function SetupIcon({ src, alt, className }: { src: string; alt: string; className?: string }) {
    // eslint-disable-next-line @next/next/no-img-element -- a small local SVG
    return <img src={src} alt={alt} aria-hidden="true" className={cn('size-7 shrink-0', className)} />;
}
