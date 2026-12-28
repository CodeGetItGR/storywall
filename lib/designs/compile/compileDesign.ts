import { asWritten, type StyleReader } from '@/lib/designs/compile/declarations';
import { readPage } from '@/lib/designs/compile/page';
import { type DesignProblem, type ProblemList, problemList } from '@/lib/designs/compile/problems';
import { movementNames, notTooDeep, readStyles, rootPictures } from '@/lib/designs/compile/styles';
import { DESIGN_FORMAT, designFileSchema, type DesignPack, designPackSchema } from '@/lib/designs/format';

export type DesignFiles = ReadonlyMap<string, Uint8Array<ArrayBuffer>>;
export type PictureSize = { width: number; height: number };

type CompileOptions = {
    // How big a picture is. The browser decodes it; a test says it.
    measure: (bytes: Uint8Array<ArrayBuffer>, path: string) => Promise<PictureSize>;
};

export type CompiledDesign = {
    // None while something is wrong.
    pack: DesignPack | null;
    problems: DesignProblem[];
    // Each picture's place in the file, by its id in the pack.
    files: Record<string, string>;
};

const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

async function fingerprint(bytes: Uint8Array<ArrayBuffer>, length: number): Promise<string> {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return [...hash.slice(0, length)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

// The same picture has the same id in every version of a design.
const pictureId = async (bytes: Uint8Array<ArrayBuffer>) => `p-${await fingerprint(bytes, 10)}`;

function readJson(bytes: Uint8Array): unknown {
    try {
        return JSON.parse(decode(bytes));
    } catch {
        return null;
    }
}

// The styles of a <style>, or of the .css file next to the page that a <link> names.
function readSheet(element: Element, files: DesignFiles, problems: ProblemList): string {
    if (element.localName === 'style') {
        for (const { name } of [...element.attributes]) if (name !== 'type') problems.add('attribute', `${name} (style)`);
        return element.textContent ?? '';
    }
    const href = element.getAttribute('href') ?? '';
    if (/^(\w+:|\/\/)/.test(href)) problems.add('address', href);
    else if (element.getAttribute('rel') !== 'stylesheet' || !/^[\w-]+\.css$/.test(href)) problems.add('tag', 'link');
    else {
        const more = [...element.attributes].filter(({ name }) => !['rel', 'href', 'type'].includes(name));
        more.forEach(({ name }) => problems.add('attribute', `${name} (link)`));
        const file = files.get(href);
        if (file) return decode(file);
        problems.add('fileMissing', href);
    }
    return '';
}

// Turns a designer's files into a pack the page can draw. It reads them and never runs them: the page goes through
// DOMParser, which loads and executes nothing.
export async function compileDesign(files: DesignFiles, { measure }: CompileOptions): Promise<CompiledDesign> {
    const problems = problemList();
    const page = files.get('index.html');
    const json = files.get('design.json');
    if (!page) problems.add('fileMissing', 'index.html');
    if (!json) problems.add('fileMissing', 'design.json');
    if (!page || !json) return { pack: null, problems: problems.all, files: {} };

    const parsed = designFileSchema.safeParse(readJson(json));
    if (!parsed.success) {
        parsed.error.issues.forEach((issue) => problems.add('designFile', issue.path.join('.')));
        return { pack: null, problems: problems.all, files: {} };
    }
    const design = parsed.data;

    // Pictures
    const pictures: DesignPack['pictures'] = {};
    const pictureIds = new Map<string, string>();
    const numbers = new Map<string, number>();
    const paths = [...files.keys()].filter((path) => path.startsWith('img/')).sort();
    const measured = await Promise.all(
        paths.map(async (path) => {
            const bytes = files.get(path)!;
            const [id, size] = await Promise.all([pictureId(bytes), measure(bytes, path).catch(() => null)]);
            return { path, id, size };
        }),
    );
    for (const { path, id, size } of measured) {
        const alt = design.pictures[path];
        if (!alt) problems.add('pictureWords', path);
        if (!size) problems.add('pictureMissing', path);
        else if (size.width > 4096 || size.height > 4096) problems.add('pictureSize', path);
        // Two copies of one picture share a number. One with something wrong gets one too, so its uses aren't reported.
        const number = pictures[id]?.number ?? Object.keys(pictures).length + 1;
        pictureIds.set(path, id);
        numbers.set(path, number);
        if (alt && size) pictures[id] ??= { number, width: size.width, height: size.height, alt };
    }

    // The opening
    const openingPicture = (path: string) => {
        const id = pictureIds.get(path);
        if (id === undefined) problems.add(path.startsWith('img/') ? 'pictureMissing' : 'address', path);
        return id ?? '';
    };
    const readOpening = ({ pictures: { curtain, trim }, ...rest }: NonNullable<typeof design.opening>) => ({
        ...rest,
        pictures: { curtain: openingPicture(curtain), ...(trim !== undefined && { trim: openingPicture(trim) }) },
    });
    const opening = design.opening && readOpening(design.opening);

    // Styles and elements
    const document = new DOMParser().parseFromString(notTooDeep(decode(page), problems), 'text/html');
    const sheets = [...document.querySelectorAll('style, link')];
    const css = notTooDeep(sheets.map((element) => readSheet(element, files, problems)).join('\n'), problems);
    sheets.forEach((element) => element.remove());
    // design-kit.js is the designer's own checker: left out, like any script.
    document.querySelectorAll('script[src="design-kit.js"]').forEach((element) => element.remove());
    document
        .querySelectorAll('head script, head base, head meta[http-equiv]')
        .forEach((element) => problems.add('tag', element.tagName.toLowerCase()));
    // Neither element is in the pack, so what stands on them would be lost.
    for (const { localName, attributes } of [document.documentElement, document.body])
        for (const { name } of [...attributes]) if (name !== 'lang') problems.add('attribute', `${name} (${localName})`);
    const reader: StyleReader = { problems, pictures: numbers, movements: movementNames(css) };
    const { rules, movements } = readStyles(css, reader);
    const sections = readPage(document.body, { ...reader, design, pictureIds });
    const root = rootPictures(rules);
    for (const picture of Object.values(pictures)) if (root.has(picture.number)) picture.root = true;

    if (problems.all.length) return { pack: null, problems: problems.all, files: {} };
    const content = {
        format: DESIGN_FORMAT,
        name: design.name,
        fonts: design.fonts,
        colors: design.colors,
        texts: design.texts,
        labels: design.labels,
        pictures,
        sections,
        rules,
        movements,
        // Left out where there is none: a design from before openings keeps its id.
        ...(opening && { opening }),
    };
    const id = await fingerprint(new Uint8Array(new TextEncoder().encode(JSON.stringify(content))), 5);
    const pack = designPackSchema.safeParse({ ...content, id });
    if (!pack.success) {
        pack.error.issues.forEach((issue) => problems.add('tooBig', asWritten(issue.path.join('.'))));
        return { pack: null, problems: problems.all, files: {} };
    }
    return { pack: pack.data, problems: [], files: Object.fromEntries([...pictureIds].map(([path, id]) => [id, path])) };
}
