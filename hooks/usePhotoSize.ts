'use client';

import { useEffect, useState } from 'react';

type PhotoSize = { width: number; height: number };

// A photo's own size, read from the picture itself. Null until it has loaded, and without a url.
export function usePhotoSize(url: string | null): PhotoSize | null {
    const [measured, setMeasured] = useState<(PhotoSize & { url: string }) | null>(null);

    useEffect(() => {
        if (!url) return;
        const image = new Image();
        image.onload = () => setMeasured({ url, width: image.naturalWidth, height: image.naturalHeight });
        image.src = url;
        return () => {
            image.onload = null;
        };
    }, [url]);

    return measured && measured.url === url ? measured : null;
}
