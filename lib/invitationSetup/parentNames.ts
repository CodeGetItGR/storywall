// A partner's parents are one text on the invitation, "Νίκος & Ελένη"; the wizard has a field for each. A second parent
// alone ends in a space, which guests can't see and the wizard reads back: the text has no other room for whose it is.
export type ParentNames = readonly [string, string];

export function joinParents(names: ParentNames): string {
    const [first, second] = names.map((name) => name.trim());
    if (first && second) return `${first} & ${second}`;
    return second ? `${second} ` : first;
}

export function splitParents(text: string): ParentNames {
    const [first, ...rest] = text.split('&');
    if (rest.length === 0 && first.endsWith(' ')) return ['', first.trim()];
    return [first.trim(), rest.join('&').trim()];
}
