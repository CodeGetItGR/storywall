// What a screen reader is told when an item comes into view: the event's own words in it and what its pictures show, without
// what is only there to look at or to press.
const LEFT_OUT = '[aria-hidden="true"], button, a, style, .dz_part';

export function wordsOf(item: Element): string {
    const said: string[] = [];
    const add = (node: Node) => {
        if (node instanceof Text) said.push(node.data);
        if (!(node instanceof Element) || node.matches(LEFT_OUT)) return;
        if (node instanceof HTMLImageElement) said.push(node.alt);
        node.childNodes.forEach(add);
    };
    add(item);
    return said
        .map((one) => one.trim())
        .filter(Boolean)
        .join(', ');
}
