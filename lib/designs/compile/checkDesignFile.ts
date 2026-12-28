import { type CompiledDesign, compileDesign, type DesignFiles } from '@/lib/designs/compile/compileDesign';
import { measurePicture } from '@/lib/designs/compile/measurePicture';
import type { DesignProblem } from '@/lib/designs/compile/problems';
import { DesignZipError, MAX_ZIP_BYTES, readDesignZip } from '@/lib/designs/compile/zip';

export type CheckedDesign = { design: CompiledDesign; files: DesignFiles; problems: DesignProblem[]; fileBytes: number };

function unzip(bytes: Uint8Array) {
    try {
        return readDesignZip(bytes);
    } catch (error) {
        if (error instanceof DesignZipError) return null;
        throw error;
    }
}

const NOTHING_READ: CompiledDesign = { pack: null, problems: [], files: {}, details: null };

// A file chosen in admin, read and compiled in the browser. Null when it isn't a zip.
// eventType: the design's own, when the file is a new version of it. A version can't move it to another.
export async function checkDesignFile(file: File, eventType: string | null): Promise<CheckedDesign | null> {
    const fileBytes = file.size;
    if (fileBytes > MAX_ZIP_BYTES) {
        const problems: DesignProblem[] = [{ code: 'zipTooBig', detail: `${Math.ceil(fileBytes / 1024 / 1024)} MB` }];
        return { design: NOTHING_READ, files: new Map(), problems, fileBytes };
    }
    const zip = unzip(new Uint8Array(await file.arrayBuffer()));
    if (!zip) return null;
    const { files } = zip;
    if (!files.size && zip.problems.length) return { design: NOTHING_READ, files, problems: zip.problems, fileBytes };

    const design = await compileDesign(files, { measure: measurePicture });
    const problems = [...zip.problems, ...design.problems];
    const other = design.details?.eventType;
    if (eventType && other && other !== eventType) problems.push({ code: 'eventType', detail: other });
    return { design, files, problems, fileBytes };
}
