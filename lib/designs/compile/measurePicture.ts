import type { PictureSize } from '@/lib/designs/compile/compileDesign';

// A picture's own size, from the browser's decoder. A file that isn't a picture is refused here.
export async function measurePicture(bytes: Uint8Array<ArrayBuffer>): Promise<PictureSize> {
    const bitmap = await createImageBitmap(new Blob([bytes]));
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
}
