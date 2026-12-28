import { Playpen_Sans } from 'next/font/google';

// The circus's font. Only designs use it, so hosts don't find it in their list.
// Not preloaded: Google keeps the plain Greek letters in a third file, "math", so the two that would come first can't write a
// Greek word, and their 300 kB held up the scripts that draw the curtain.
export const playpenSans = Playpen_Sans({
    weight: ['400', '600', '800'],
    subsets: ['greek', 'latin'],
    display: 'swap',
    preload: false,
    variable: '--smd-font-playpen-sans',
});
