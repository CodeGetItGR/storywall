// How far a font file's own x-height (the height of a lowercase letter) may be from the one it draws.
const TOLERANCE = 0.25;

// Big enough that the canvas's rounding doesn't matter.
const SAMPLE_SIZE = 200;

// The x-height the font file gives, as a share of the font size: ex is measured with it.
function declaredXHeight(text: HTMLElement, fontSize: number): number {
    const { fontSizeAdjust, textIndent } = text.style;
    text.style.fontSizeAdjust = 'none';
    text.style.textIndent = '100ex';
    const ex = parseFloat(getComputedStyle(text).textIndent) / 100;
    text.style.fontSizeAdjust = fontSizeAdjust;
    text.style.textIndent = textIndent;
    return ex / fontSize;
}

// The height the browser draws an "x" at, as a share of the font size.
function drawnXHeight({ fontStyle, fontWeight, fontFamily }: CSSStyleDeclaration): number {
    const context = document.createElement('canvas').getContext('2d');
    if (!context) return Number.NaN;
    context.font = `${fontStyle} ${fontWeight} ${SAMPLE_SIZE}px ${fontFamily}`;
    return context.measureText('x').actualBoundingBoxAscent / SAMPLE_SIZE;
}

// font-size-adjust sizes a font by the x-height its file gives. A few files give a wrong one (Junicode: a third of the
// real height), and the browser then draws the text that many times too big. True for such a font on a text with
// font-size-adjust; false when it can't be measured.
export function declaresWrongXHeight(text: HTMLElement): boolean {
    const style = getComputedStyle(text);
    if (!style.fontSizeAdjust || style.fontSizeAdjust === 'none') return false;
    const drawn = drawnXHeight(style);
    const declared = declaredXHeight(text, parseFloat(style.fontSize));
    return Math.abs(declared / drawn - 1) > TOLERANCE;
}
