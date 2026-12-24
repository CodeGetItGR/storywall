'use client';

import { useRef } from 'react';

import { useSectionTint } from '@/hooks/usePhotoTextTint';
import { tintBackground } from '@/lib/invitation/photoContrast';
import type { SectionPhotoTint } from '@/lib/invitation/render';

// A soft layer between a section's photo and its text, once how light the
// photo is is known. `.smd-photo-tint-text-light` turns text with
// no colour of its own white. While the photo is measured the layer is marked,
// so the visual check knows to wait for it.
export function PhotoTextTint(section: SectionPhotoTint) {
    const ref = useRef<HTMLDivElement>(null);
    const tint = useSectionTint(ref, section);

    return (
        <div
            ref={ref}
            className={tint ? `smd-photo-tint smd-photo-tint-text-${tint.text}` : 'smd-photo-tint'}
            style={tint ? { background: tintBackground(tint) } : undefined}
            data-photo-tone={tint === undefined ? 'pending' : undefined}
            aria-hidden
        />
    );
}
