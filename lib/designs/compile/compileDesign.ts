import { INVITATION_THEME_EVENT_TYPES, type InvitationThemeEventType } from '@/lib/adminInvitationThemes';
import { asWritten, type StyleReader } from '@/lib/designs/compile/declarations';
import { checkRequired, readPage } from '@/lib/designs/compile/page';
import { type DesignProblem, type ProblemList, problemList } from '@/lib/designs/compile/problems';
import { movementNames, notTooDeep, readStyles, rootPictures } from '@/lib/designs/compile/styles';
import { DESIGN_FORMAT, type DesignFile, designFileSchema, type DesignPack, designPackSchema } from '@/lib/designs/format';

export type DesignFiles = ReadonlyMap<string, Uint8Array<ArrayBuffer>>;
export type PictureSize = { width: number; height: number };

type CompileOptions = {
    // How big a picture is. The browser decodes it; a test says it.
    measure: (bytes: Uint8Array<ArrayBuffer>, path: string) => Promise<PictureSize>;
};

// What design.json says about the design itself: a first upload makes the design in admin with it.
export type DesignDetails = {
    name: string;
    eventType: InvitationThemeEventType | null;
    // The picture's id in the pack
    card: { picture: string; color: string } | null;
};

export type CompiledDesign = {
    // None while something is wrong.
    pack: DesignPack | null;
    problems: DesignProblem[];
    // Each picture's place in the file, by its id in the pack.
    files: Record<string, string>;
    // None when design.json can't be read.
    details: DesignDetails | null;
};

const MB = 1024 * 1024;
const MAX_PICTURE = 5 * MB;
const MAX_ALL_PICTURES = 6 * MB;
const MAX_PICTURES = 120;
// The server refuses a longer one.
const MAX_PACK_BYTES = 300 * 1024;

// Null for a file saved in another encoding, as an old Windows saves Greek: read as it is, its words would be broken letters.
function readText(bytes: Uint8Array, path: string, problems: ProblemList): string | null {
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
        problems.add('notUtf8', path);
        return null;
    }
}

async function fingerprint(bytes: Uint8Array<ArrayBuffer>, length: number): Promise<string> {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return [...hash.slice(0, length)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

// The same picture has the same id in every version of a design.
const pictureId = async (bytes: Uint8Array<ArrayBuffer>) => `p-${await fingerprint(bytes, 10)}`;

function readJson(text: string): unknown {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}

// Not yet for graduations (KAN-359), though a painted theme can be.
const EVENT_TYPES = INVITATION_THEME_EVENT_TYPES.filter((type) => type !== 'GRADUATION');

// One for now: a theme belongs to one type of event.
function readEventType({ eventTypes }: DesignFile, problems: ProblemList): DesignDetails['eventType'] {
    if (eventTypes.length > 1) problems.add('oneEventType', eventTypes.join(', '));
    const known = EVENT_TYPES.find((type) => type === eventTypes[0]);
    if (!known) problems.add('eventType', eventTypes[0]);
    return known ?? null;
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
        if (file) return readText(file, href, problems) ?? '';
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
    const pageText = page ? readText(page, 'index.html', problems) : null;
    const jsonText = json ? readText(json, 'design.json', problems) : null;
    if (pageText === null || jsonText === null) return { pack: null, problems: problems.all, files: {}, details: null };

    const parsed = designFileSchema.safeParse(readJson(jsonText));
    if (!parsed.success) {
        parsed.error.issues.forEach((issue) => problems.add('designFile', issue.path.join('.')));
        return { pack: null, problems: problems.all, files: {}, details: null };
    }
    const design = parsed.data;
    const details: DesignDetails = { name: design.name, eventType: readEventType(design, problems), card: null };

    // Pictures
    const pictures: DesignPack['pictures'] = {};
    const pictureIds = new Map<string, string>();
    const numbers = new Map<string, number>();
    const paths = [...files.keys()].filter((path) => path.startsWith('img/')).sort();
    const weights = paths.map((path) => files.get(path)!.length);
    paths.forEach((path, at) => weights[at] > MAX_PICTURE && problems.add('pictureWeight', path));
    const weight = weights.reduce((sum, one) => sum + one, 0);
    if (weight > MAX_ALL_PICTURES) problems.add('pictureWeight', `${(weight / MB).toFixed(1)} MB`);
    if (paths.length > MAX_PICTURES) problems.add('pictureCount', String(paths.length));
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

    // The card
    if (design.card) {
        const picture = pictureIds.get(design.card.picture);
        if (picture) details.card = { picture, color: design.card.color };
        else problems.add('cardPicture', design.card.picture);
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
    const html = notTooDeep(pageText, problems);
    const document = new DOMParser().parseFromString(html, 'text/html');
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
    // Nothing was read of a page that is too deep, and that is said already.
    if (html || !pageText) checkRequired(document.body, problems);
    const root = rootPictures(rules);
    for (const picture of Object.values(pictures)) if (root.has(picture.number)) picture.root = true;

    if (problems.all.length) return { pack: null, problems: problems.all, files: {}, details };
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
        return { pack: null, problems: problems.all, files: {}, details };
    }
    const bytes = new TextEncoder().encode(JSON.stringify(pack.data)).length;
    if (bytes > MAX_PACK_BYTES) {
        problems.add('tooBig', `${Math.ceil(bytes / 1024)} KB`);
        return { pack: null, problems: problems.all, files: {}, details };
    }
    return { pack: pack.data, problems: [], files: Object.fromEntries([...pictureIds].map(([path, id]) => [id, path])), details };
}
