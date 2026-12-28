import { Playpen_Sans } from 'next/font/google';

// The circus's font. A live design names a font from our library; this one isn't in it yet.
// Not preloaded: Google keeps the plain Greek letters in a third file, "math", so the two that would come first can't write a
// Greek word, and their 300 kB held up the scripts that draw the curtain.
export const proofFont = Playpen_Sans({ weight: ['400', '600', '800'], subsets: ['greek', 'latin'], display: 'swap', preload: false });
