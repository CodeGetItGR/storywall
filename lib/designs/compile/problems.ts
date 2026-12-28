// What is wrong with a designer's file. A code and the detail it is about, never a sentence: admin words them.
export const PROBLEM_CODES = [
    'zipTooBig',
    'fileName',
    'fileUnknown',
    'fileMissing',
    'notUtf8',
    'designFile',
    'oneEventType',
    'eventType',
    'cardPicture',
    'sectionUnknown',
    'sectionTwice',
    'sectionMissing',
    'outsideSection',
    'tag',
    'attribute',
    'mark',
    'looseText',
    'placeUnknown',
    'placeMissing',
    'placeNotEmpty',
    'drawing',
    'headingWords',
    'gameWords',
    'list',
    'itemOnly',
    'tapButton',
    'buttonName',
    'label',
    'pictureMissing',
    'pictureWords',
    'pictureSize',
    'pictureWeight',
    'pictureCount',
    'cssSyntax',
    'atRule',
    'nested',
    'selector',
    'property',
    'partStyle',
    'value',
    'important',
    'font',
    'position',
    'address',
    'unit',
    'contentWords',
    'tooBig',
] as const;
export type ProblemCode = (typeof PROBLEM_CODES)[number];

export type DesignProblem = { code: ProblemCode; section?: string; detail?: string };

export type ProblemList = {
    readonly all: DesignProblem[];
    add: (code: ProblemCode, detail?: string, section?: string) => void;
};

// The same problem is listed once, however many times the file has it.
export function problemList(): ProblemList {
    const all: DesignProblem[] = [];
    const seen = new Set<string>();
    return {
        all,
        add: (code, detail, section) => {
            const key = [code, section, detail].join('\n');
            if (seen.has(key)) return;
            seen.add(key);
            all.push({ code, ...(section && { section }), ...(detail && { detail }) });
        },
    };
}
