import { ApiError } from '@/lib/api/client';
import { isDraftPhotoLimit } from '@/lib/invitation/draftPhotos';
import { type TrialRefusal, trialRefusal } from '@/lib/invitationTrial/refusals';

// The host's photos (old wedartUploadGalleryImage): JPEG, PNG or WebP of at most
// 10 MB as picked, made smaller in the browser before sending, since the server
// takes at most 5 MB and 4096 px a side and scales anything past 2560 px down anyway.

export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp';
const PHOTO_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;

// What browser-image-compression is asked for.
export const PHOTO_COMPRESSION = { maxSizeMB: 1.5, maxWidthOrHeight: 2560, initialQuality: 0.85, useWebWorker: true } as const;

// Why a photo isn't on the page: a file the server would refuse, a failed upload,
// a draft or feed (100) or an account (300) with no room left, a gallery that holds 10 already, or an unpaid event's
// invitation at its limit; without an event yet, also what the server says of that. usePhotoProblemText has the words.
export type PhotoProblem = 'type' | 'size' | 'failed' | 'full' | 'galleryFull' | 'draftFull' | TrialRefusal;

const NO_ROOM_CODES = new Set([5213, 5215, 5228]);

export function photoFileProblem(file: Pick<File, 'type' | 'size'>): PhotoProblem | null {
    if (!PHOTO_TYPES.includes(file.type)) return 'type';
    if (file.size > PHOTO_MAX_BYTES) return 'size';
    return null;
}

export function photoUploadProblem(error: unknown): PhotoProblem {
    if (isDraftPhotoLimit(error)) return 'draftFull';
    if (error instanceof ApiError && NO_ROOM_CODES.has(Number(error.problem?.errorCode))) return 'full';
    return trialRefusal(error) ?? 'failed';
}

// Smaller before sending; the original goes when the browser can't make it smaller.
export async function compressPhoto(file: File, onProgress?: (percent: number) => void): Promise<File> {
    try {
        const { default: imageCompression } = await import('browser-image-compression');
        return await imageCompression(file, { ...PHOTO_COMPRESSION, onProgress });
    } catch {
        return file;
    }
}

// One photo checked, made smaller and sent: what the upload answered, or why the photo isn't on the page.
export type CheckedPhotoUpload<T> = { image: T; problem: null } | { image: null; problem: PhotoProblem };

export async function uploadCheckedPhoto<T>(file: File, send: (file: File) => Promise<T>): Promise<CheckedPhotoUpload<T>> {
    const found = photoFileProblem(file);
    if (found) return { image: null, problem: found };
    try {
        return { image: await send(await compressPhoto(file)), problem: null };
    } catch (error) {
        return { image: null, problem: photoUploadProblem(error) };
    }
}

// The upload's progress as one number: making the file smaller is the first 90%,
// and the last part waits for the server.
export function photoUploadPercent(phase: 'compressing' | 'sending', compressed: number): number {
    if (phase === 'sending') return 90;
    return Math.round(Math.min(100, Math.max(0, compressed)) * 0.9);
}
