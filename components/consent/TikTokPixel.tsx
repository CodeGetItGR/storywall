'use client';

import { type TikTokPixelOptions, useTikTokPixel } from '@/hooks/useTikTokPixel';

// The TikTok pixel. Mounted next to the Meta Pixel: on the public pages (where ad clicks arrive)
// and the checkout success page (where purchases are recorded). Its script is added by the pixel
// itself, so this renders nothing.
export function TikTokPixel(options: TikTokPixelOptions) {
    useTikTokPixel(options);
    return null;
}
