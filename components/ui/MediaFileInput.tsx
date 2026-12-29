'use client';

import type { ComponentProps } from 'react';

import { useGalleryAccept } from '@/hooks/useGalleryAccept';

type MediaFileInputProps = Omit<ComponentProps<'input'>, 'type' | 'accept'> & { accept: string };

// The file input behind every photo or video upload: it asks for the phone's gallery. The upload still checks the file.
export function MediaFileInput({ accept, ...props }: MediaFileInputProps) {
    return <input {...props} type="file" accept={useGalleryAccept(accept)} />;
}
