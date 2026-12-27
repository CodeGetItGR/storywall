import { useSyncExternalStore } from 'react';

import { galleryAccept, isSamsungInternet } from '@/lib/galleryAccept';

// The browser never changes while the page is open, so there is nothing to subscribe to.
const subscribeToNothing = () => () => {};
const readIsSamsungInternet = () => isSamsungInternet(navigator.userAgent);
const notSamsungOnServer = () => false;

// What a photo input asks the phone for. Only Samsung Internet gets the wide value: Chrome opens the gallery for the exact
// types, and an iPhone turns HEIC into JPEG only when it is given them.
export function useGalleryAccept(accept: string): string {
    const samsung = useSyncExternalStore(subscribeToNothing, readIsSamsungInternet, notSamsungOnServer);
    return samsung ? galleryAccept(accept) : accept;
}
