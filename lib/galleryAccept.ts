const IMAGE = /^image\//;
const VIDEO = /^video\//;

export function isSamsungInternet(userAgent: string): boolean {
    return /SamsungBrowser/i.test(userAgent);
}

// The `accept` value that asks for any image, or any image or video, in place of the exact types: Samsung phones may
// open the files app for a list of types and the gallery for image/*. A list with anything else stays as it is.
export function galleryAccept(accept: string): string {
    const types = accept
        .split(',')
        .map((type) => type.trim())
        .filter(Boolean);
    if (types.length === 0 || !types.every((type) => IMAGE.test(type) || VIDEO.test(type))) return accept;
    return [types.some((type) => IMAGE.test(type)) && 'image/*', types.some((type) => VIDEO.test(type)) && 'video/*'].filter(Boolean).join(',');
}
