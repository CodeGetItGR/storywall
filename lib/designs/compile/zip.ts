import { unzipSync } from 'fflate';

import type { DesignFiles } from '@/lib/designs/compile/compileDesign';
import { type DesignProblem, problemList } from '@/lib/designs/compile/problems';

export const MAX_ZIP_BYTES = 10 * 1024 * 1024;
// A few kilobytes can unpack to gigabytes. fflate makes room for the size the zip states and never writes past it, but a
// file that was stored as it is comes out whole, whatever the zip states.
const MAX_UNPACKED_BYTES = 40 * 1024 * 1024;

// What Windows and macOS put in by themselves.
const ADDED_BY_SYSTEM = /(^|\/)(__MACOSX(\/|$)|\.|Thumbs\.db$|desktop\.ini$)/i;
const OUTSIDE = /^\/|^[a-z]:|(^|\/)\.\.?(\/|$)/i;
const EXPECTED = /^(index\.html|design\.json|design-kit\.js|[\w-]+\.css|img\/[\w-]+\.(webp|png|jpe?g))$/;

export class DesignZipError extends Error {
    name = 'DesignZipError';
}

export type DesignZip = { files: DesignFiles; problems: DesignProblem[] };

// The folder all the files are in, when the designer zipped the folder and not what is inside it.
function sharedFolder(paths: string[]): string {
    const folder = paths[0]?.match(/^[^/]+\//)?.[0] ?? '';
    return folder && folder !== 'img/' && paths.every((path) => path.startsWith(folder)) ? folder : '';
}

// A designer's zip as files by their place in it. What isn't a zip throws; what is wrong inside one is in the problems.
export function readDesignZip(zip: Uint8Array): DesignZip {
    const problems = problemList();
    if (zip.length > MAX_ZIP_BYTES) problems.add('zipTooBig', `${Math.ceil(zip.length / 1024 / 1024)} MB`);
    if (problems.all.length) return { files: new Map(), problems: problems.all };

    let unpacked = 0;
    const places = new Set<string>();
    const kept = new Map<string, Uint8Array<ArrayBuffer>>();
    try {
        const entries = unzipSync(zip, {
            filter: ({ name, size, originalSize }) => {
                const path = name.replaceAll('\\', '/');
                if (OUTSIDE.test(path) || places.has(path)) problems.add('fileName', path);
                else if (!path.endsWith('/') && !ADDED_BY_SYSTEM.test(path)) {
                    places.add(path);
                    unpacked += Math.max(size, originalSize);
                    return unpacked <= MAX_UNPACKED_BYTES;
                }
                return false;
            },
        });
        for (const [name, bytes] of Object.entries(entries)) kept.set(name.replaceAll('\\', '/'), bytes as Uint8Array<ArrayBuffer>);
    } catch (error) {
        throw new DesignZipError('Not a zip', { cause: error });
    }
    if (unpacked > MAX_UNPACKED_BYTES) {
        problems.add('zipTooBig', `${Math.ceil(unpacked / 1024 / 1024)} MB`);
        return { files: new Map(), problems: problems.all };
    }

    const folder = sharedFolder([...kept.keys()]);
    const files = new Map([...kept].map(([path, bytes]) => [path.slice(folder.length), bytes]));
    for (const path of files.keys()) if (!EXPECTED.test(path)) problems.add('fileUnknown', path);
    return { files, problems: problems.all };
}
