import { type CompiledDesign, compileDesign } from '@/lib/designs/compile/compileDesign';
import { measurePicture } from '@/lib/designs/compile/measurePicture';

const FOLDER = '/design-proof';

export type ProofDesign = CompiledDesign & { urls: Record<string, string> };

async function read(path: string): Promise<Uint8Array<ArrayBuffer>> {
    const response = await fetch(`${FOLDER}/${path}`);
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
}

// The circus's troupe, read and compiled in the browser as admin will do it with an uploaded file.
export async function loadProofDesign(): Promise<ProofDesign> {
    const json = await read('design.json');
    const pictures = Object.keys((JSON.parse(new TextDecoder().decode(json)) as { pictures: object }).pictures);
    const paths = ['index.html', ...pictures];
    const files = await Promise.all(paths.map(read));
    const compiled = await compileDesign(new Map([['design.json', json], ...paths.map((path, index) => [path, files[index]] as const)]), {
        measure: measurePicture,
    });
    return { ...compiled, urls: Object.fromEntries(Object.entries(compiled.files).map(([id, path]) => [id, `${FOLDER}/${path}`])) };
}
