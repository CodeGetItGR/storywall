// A partner's parents are one text on the invitation, "Νίκος & Ελένη"; the wizard has a field for each.
export type ParentNames = readonly [string, string];

export function joinParents(names: ParentNames): string {
    return names
        .map((name) => name.trim())
        .filter(Boolean)
        .join(' & ');
}

export function splitParents(text: string): ParentNames {
    const [first, ...rest] = text.split('&');
    return [first.trim(), rest.join('&').trim()];
}
