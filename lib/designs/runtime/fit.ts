// A text marked data-fit gets smaller while its longest word is wider than the room it has, down to half its size.
// The smaller size is a mark and a variable of the app's own (design.css), over the size the design or the host gave
// it: React writes that one, and it stays as it is.

const SMALLEST = 0.5;
// Spacing between letters doesn't shrink with them, so one step can be too short.
const STEPS = 4;

const px = (value: string) => Number.parseFloat(value) || 0;
const AROUND = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'] as const;

// How wide the longest word is, or how wide the text may be. While it is asked, design.css lays the text out so.
function widthOf(text: HTMLElement, asked: 'word' | 'room'): number {
    text.dataset.measure = asked;
    const style = getComputedStyle(text);
    const around = style.boxSizing === 'border-box' ? AROUND.reduce((all, side) => all + px(style[side]), 0) : 0;
    const width = px(style.width) - around;
    text.dataset.measure = '';
    return width;
}

function leave(text: HTMLElement) {
    delete text.dataset.smaller;
    text.style.removeProperty('--dz-smaller');
    if (!text.getAttribute('style')) text.removeAttribute('style');
}

function shrink(text: HTMLElement) {
    leave(text);
    const own = px(getComputedStyle(text).fontSize);
    for (let step = 0, size = own; step < STEPS && size > own * SMALLEST; step += 1) {
        const [word, room] = [widthOf(text, 'word'), widthOf(text, 'room')];
        if (room <= 0 || word <= room) return;
        size = Math.max(own * SMALLEST, Math.floor(((size * room) / word) * 100) / 100);
        text.style.setProperty('--dz-smaller', `${size}px`);
        text.dataset.smaller = '';
    }
}

// The design may move a text from one size to another, and a size on its way would pass for its own. So that is off
// (design.css) from before the old size goes until the new one is there.
function fit(text: HTMLElement) {
    text.dataset.measure = '';
    shrink(text);
    void getComputedStyle(text).width;
    delete text.dataset.measure;
}

const isFitted = (node: Node) => Boolean((node instanceof Element ? node : node.parentElement)?.closest('.dz_fit'));
const holdsFitted = (node: Node) => node instanceof Element && (node.matches('.dz_fit') || node.querySelector('.dz_fit') !== null);

// Fits every such text in a design, now and whenever its words, its style, its font or the page's width change.
// Returns the way to stop. The class is looked for, not the mark: a text the host types in keeps only its classes.
export function fitTexts(root: HTMLElement): () => void {
    const texts = () => root.querySelectorAll<HTMLElement>('.dz_fit');
    const changes = new MutationObserver((all) => {
        // The outer element's own style holds the fonts.
        if (all.some(({ target, addedNodes }) => target === root || isFitted(target) || [...addedNodes].some(holdsFitted))) fitAll();
    });
    const fitAll = () => {
        texts().forEach(fit);
        // What was just written here isn't news.
        changes.takeRecords();
        awaitFonts();
    };
    // In the next frame: changed at once, what is watched would change size while it is being told of.
    let frame = 0;
    const fitSoon = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(fitAll);
    };
    const resized = new ResizeObserver(fitSoon);
    // Safari never says "loadingdone", so every font the page has asked for is waited for, once. While another stands in
    // for it, Safari calls it an error, and it still comes.
    const awaited = new Set<FontFace>();
    const awaitFonts = () =>
        document.fonts?.forEach((font) => {
            if (font.status === 'loaded' || font.status === 'unloaded' || awaited.has(font)) return;
            awaited.add(font);
            font.loaded.then(
                () => awaited.has(font) && fitSoon(),
                () => {},
            );
        });

    fitAll();
    changes.observe(root, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    resized.observe(root);
    document.fonts?.addEventListener('loadingdone', fitAll);
    return () => {
        changes.disconnect();
        resized.disconnect();
        cancelAnimationFrame(frame);
        awaited.clear();
        document.fonts?.removeEventListener('loadingdone', fitAll);
        texts().forEach(leave);
    };
}
