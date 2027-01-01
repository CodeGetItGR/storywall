export interface MediaEstimateConfig {
    estimateAvgImageBytes: number;
    estimateAvgVideoBytes: number;
    estimateImageRatio: number;
}

export const PLAN_COMPARISON_EMPTY = '-';

export type MediaFits = { photos: number; videos: number };

// How many photos and videos a space holds together. Null: no limit.
function mediaFits(storageBytes: number | null, config: MediaEstimateConfig): MediaFits | null {
    if (storageBytes === null) return null;
    return {
        photos: Math.max(1, Math.floor((storageBytes * config.estimateImageRatio) / config.estimateAvgImageBytes)),
        videos: Math.max(1, Math.floor((storageBytes * (1 - config.estimateImageRatio)) / config.estimateAvgVideoBytes)),
    };
}

export function mediaEstimate(storageBytes: number | null, config: MediaEstimateConfig): { images: string; videos: string } | null {
    const fits = mediaFits(storageBytes, config);
    return fits && { images: fits.photos.toLocaleString(), videos: fits.videos.toLocaleString() };
}

// The same for a sentence that says "about": photos in tens, never more than fit.
export function mediaAbout(storageBytes: number | null, config: MediaEstimateConfig): MediaFits | null {
    const fits = mediaFits(storageBytes, config);
    return fits && { ...fits, photos: fits.photos < 10 ? fits.photos : Math.floor(fits.photos / 10) * 10 };
}

export function formatPlanText(value: string | null): string {
    return value?.trim() ? value : PLAN_COMPARISON_EMPTY;
}
