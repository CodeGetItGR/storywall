import type { DesignPack } from '@/lib/designs/format';
import type { ThemeDesign } from '@/lib/invitation/theme';

const PLAIN = { mode: 'cover' as const, stableRepeat: false };

// A design as a painted theme that paints nothing. The app's own parts in its page take their colours and fonts from it.
export function designTheme({ colors, fonts }: Pick<DesignPack, 'colors' | 'fonts'>): ThemeDesign {
    const { text, primary, secondary, buttonBg, buttonText } = colors;
    return {
        backgrounds: { top: PLAIN, content: PLAIN, extra: PLAIN },
        art: {},
        colors: { text, primary, secondary, buttonBg, buttonText },
        fonts,
        autoTextContrast: true,
        photoShape: 'rounded',
        textAnimation: 'none',
        elements: [],
        frames: [],
        transitions: [],
    };
}
